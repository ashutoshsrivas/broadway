#!/usr/bin/env node
/**
 * Reads every <T k="...">default</T> out of the source and writes the entries
 * file the registry generator consumes.
 *
 * The codemod that first created these wrote its findings to a temp file, and
 * the registry was generated from that. Which was fine exactly once. The
 * moment anybody edited a <T> by hand -- renaming a key, changing a default,
 * adding one -- the registry was describing a version of the source that no
 * longer existed, and nothing complained, because a stale registry still
 * compiles. It just quietly offers the shop a box that edits a key no
 * component reads any more.
 *
 * So the source is the input now. Run this, then gen-ui-text.js, and the
 * registry cannot be out of step with what is on screen:
 *
 *   node scripts/extract-ui-text.js && node scripts/gen-ui-text.js
 */
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const OUT = process.argv[2] || "/private/tmp/ui-text-entries.json";
const ROOT = "src";
const SKIP = /(^|\/)(admin|edit)(\/|$)/;

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.tsx$/.test(p) && !SKIP.test(p)) files.push(p);
  }
})(ROOT);

const decode = (s) =>
  s
    .replace(/&rsquo;/g, "’").replace(/&lsquo;/g, "‘")
    .replace(/&rdquo;/g, "”").replace(/&ldquo;/g, "“")
    .replace(/&mdash;/g, "—").replace(/&ndash;/g, "–")
    .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ");

const entries = [];
const seen = new Map();

for (const file of files.sort()) {
  const src = fs.readFileSync(file, "utf8");
  if (!src.includes("<T ")) continue;
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  const visit = (node) => {
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText(sf) === "T") {
      const attr = node.openingElement.attributes.properties.find(
        (a) => ts.isJsxAttribute(a) && a.name.getText(sf) === "k",
      );
      if (attr && attr.initializer && ts.isStringLiteral(attr.initializer)) {
        const key = `ui.${attr.initializer.text}`;
        // Only the literal text counts as the default. A <T> wrapping an
        // expression has no fixed wording to show in the admin box.
        const text = node.children
          .filter((c) => c.kind === ts.SyntaxKind.JsxText)
          .map((c) => c.getFullText(sf))
          .join("");
        const def = decode(text).replace(/\s+/g, " ").trim();
        if (def) {
          if (seen.has(key)) {
            if (seen.get(key) !== def) {
              console.warn(`  ! ${key} has two different defaults; keeping the first`);
            }
          } else {
            seen.set(key, def);
            entries.push({ key: key.replace(/^ui\./, ""), default: def, file: file.replace("src/", "") });
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

fs.writeFileSync(OUT, JSON.stringify(entries, null, 2));
console.log(`${entries.length} labels read from ${files.length} files → ${OUT}`);
