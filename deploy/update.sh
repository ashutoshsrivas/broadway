#!/usr/bin/env bash
# Pull the latest main and restart Broadway Opticals in place.
#
#   ssh ubuntu@<host> 'bash /var/www/broadway/deploy/update.sh'
#
# Safe to re-run. It does not touch .env or the database contents; schema
# changes are applied with `prisma db push`.
#
# Everything below sits inside main(), which is not a style preference. This
# script git-pulls itself: the file on disk changes while bash is part way
# through reading it, and bash reads a script in chunks by byte offset. A
# pull that makes the file longer can leave it resuming at an offset that is
# now the middle of a line, running a fragment of a command. Wrapping the
# body in a function makes bash parse all of it before it runs any of it, so
# what executes is always the version that was on disk at the start.
set -eEuo pipefail

main() {
  APP_DIR=/var/www/broadway
  cd "$APP_DIR"

  echo "→ pulling"
  git pull --ff-only origin main

  echo "→ installing dependencies"
  npm ci --no-audit --no-fund

  # npm ci replaces node_modules wholesale, but Turbopack's persistent cache
  # under .next survives it and then points at files that are no longer there.
  # The build fails with a wall of "Module not found" against next/font
  # internals, which reads as a fonts or a network problem and is neither.
  # Clearing it costs a few seconds of a build we are doing anyway.
  echo "→ clearing the build cache"
  rm -rf .next/cache .next/turbopack

  echo "→ syncing database schema"
  npx prisma generate
  npx prisma db push --skip-generate

  # Turbopack empties the output directory before it writes a new build, so a
  # build that fails leaves no standalone bundle at all -- and pm2 runs from
  # inside it. The running process survives on open file handles, which hides
  # the problem: the site stays up, and the next restart has nothing to start
  # from. Keep the last good bundle until a new one exists.
  echo "→ keeping the last good bundle"
  rm -rf .next/standalone.prev
  if [ -f .next/standalone/server.js ]; then
    cp -a .next/standalone .next/standalone.prev
  fi

  restore_last_good_bundle() {
    if [ -d .next/standalone.prev ] && [ ! -f .next/standalone/server.js ]; then
      echo "!! the build failed and left no bundle — restoring the last good one"
      rm -rf .next/standalone
      mv .next/standalone.prev .next/standalone
      echo "!! the site is still serving the previous build; nothing was deployed"
    fi
  }
  trap restore_last_good_bundle ERR

  echo "→ building"
  # The instance has 908 MB of RAM plus swap; capping the heap keeps the build
  # from being OOM-killed partway through.
  NODE_OPTIONS='--max-old-space-size=1536' npm run build

  # The standalone bundle resolves public/ and .next/static relative to its own
  # directory, so both are copied in beside server.js on every build.
  echo "→ preparing standalone bundle"
  rm -rf .next/standalone/public .next/standalone/.next/static
  cp -r public .next/standalone/public
  mkdir -p .next/standalone/.next
  cp -r .next/static .next/standalone/.next/static
  cp .env .next/standalone/.env
  chmod 600 .next/standalone/.env

  echo "→ restarting"
  pm2 reload broadway --update-env
  pm2 save

  sleep 2
  curl -fsS -o /dev/null -w "→ health check: HTTP %{http_code}\n" http://127.0.0.1:3000/

  # Only once the new build is up and answering is the old one worth losing.
  rm -rf .next/standalone.prev
  echo "✓ deployed"
}

main "$@"
