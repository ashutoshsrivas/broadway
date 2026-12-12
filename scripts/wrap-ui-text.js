#!/usr/bin/env node
/**
 * Wraps the plain words written into components in <T>, so the shop can
 * rewrite any of them from the admin panel.
 *
 *   <button>Add to Cart</button>
 *   <button><T k="cart.add-to-cart">Add to Cart</T></button>
 *
 * Driven off the TypeScript syntax tree rather than a regular expression,
 * because a regex cannot tell the > of `Record<string, string>` from the >
 * that closes a tag -- and a codemod that is wrong once in sixty files is
 * worse than no codemod at all. Only JsxText is touched: the words that
 * actually appear between tags, never a type, a string prop or a comment.
 *
 * Whitespace around the words is put back verbatim outside the new tag,
 * because in JSX a single space before a sibling element is meaningful and
 * losing it would close up "Home / Our Story".
 *
 * Run:  node scripts/wrap-ui-text.js <file|dir> [...]   (--dry to preview)
 */
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const DRY = process.argv.includes("--dry");
const TARGETS = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const OUT = process.env.UI_TEXT_OUT || "/private/tmp/ui-text-entries.json";

const ENTITIES = {
  "&rsquo;": "’", "&lsquo;": "‘", "&rdquo;": "”", "&ldquo;": "“",
  "&amp;": "&", "&mdash;": "—", "&ndash;": "–", "&nbsp;": " ",
  "&hellip;": "…", "&middot;": "·", "&times;": "×", "&quot;": '"',
};
const decode = (s) => s.replace(/&[a-z]+;/g, (e) => ENTITIES[e] ?? e);

const slug = (s) =>
  decode(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    .split("-").filter(Boolean).slice(0, 6).join("-");

function areaOf(file) {
  return file
    .replace(/^src\//, "")
    .replace(/\.tsx$/, "")
    .replace(/^app\/\(store\)\//, "page.")
    .replace(/^components\//, "")
    .replace(/\/page$/, "")
    .replace(/\//g, ".")
    .replace(/[^A-Za-z0-9.]/g, "")
    .toLowerCase();
}

/** Words worth offering the shop, as opposed to punctuation and separators. */
function isLabel(text) {
  const t = decode(text).replace(/\s+/g, " ").trim();
  if (t.length < 2 || t.length > 160) return false;
  if (!/[A-Za-z]{2}/.test(t)) return false;
  return true;
}

const entries = [];

function run(file) {
  const src = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  const edits = [];
  const used = new Set();

  const visit = (node) => {
    if (node.kind === ts.SyntaxKind.JsxText) {
      const raw = node.getFullText(sf);
      if (isLabel(raw)) {
        // Already inside a <T>: leave it be, so the script is safe to re-run.
        const tag = node.parent && node.parent.openingElement;
        const name = tag && tag.tagName && tag.tagName.getText(sf);
        if (name !== "T") {
          const lead = raw.match(/^\s*/)[0];
          const trail = raw.match(/\s*$/)[0];
          const core = raw.slice(lead.length, raw.length - trail.length);

          let key = `${areaOf(file)}.${slug(core)}`;
          let n = 2;
          while (used.has(key)) key = `${areaOf(file)}.${slug(core)}-${n++}`;
          used.add(key);

          edits.push({
            start: node.getFullStart(),
            end: node.getFullStart() + raw.length,
            text: `${lead}<T k="${key}">${core}</T>${trail}`,
          });
          // JSX collapses a run of whitespace to one space before it reaches
          // the browser, so the registry records the words the same way.
          entries.push({
            key,
            default: decode(core).replace(/\s+/g, " ").trim(),
            file: file.replace("src/", ""),
          });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);

  if (!edits.length) return;

  let next = src;
  for (const e of edits.sort((a, b) => b.start - a.start)) {
    next = next.slice(0, e.start) + e.text + next.slice(e.end);
  }

  if (!/from "@\/components\/edit\/T"/.test(next)) {
    // After the last import, whichever shape it is. Getting this wrong would
    // put the import above "use client".
    let at = -1;
    for (const re of [/^import .*;$/gm, /^\} from "[^"]+";$/gm]) {
      for (const m of next.matchAll(re)) at = Math.max(at, m.index + m[0].length);
    }
    if (at < 0) {
      console.warn(`!! ${file}: no import to anchor to, skipped`);
      return;
    }
    next = next.slice(0, at) + '\nimport { T } from "@/components/edit/T";' + next.slice(at);
  }

  if (DRY) console.log(`${file}: ${edits.length}`);
  else fs.writeFileSync(file, next);
}

function walk(p) {
  const st = fs.statSync(p);
  if (st.isDirectory()) {
    for (const e of fs.readdirSync(p)) {
      if (e === "admin" || e === "edit") continue;
      walk(path.join(p, e));
    }
  } else if (p.endsWith(".tsx")) run(p);
}

for (const t of TARGETS) walk(t);
fs.writeFileSync(OUT, JSON.stringify(entries, null, 2));
console.log(`${entries.length} labels across ${new Set(entries.map((e) => e.file)).size} files`);
