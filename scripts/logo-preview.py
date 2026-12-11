#!/usr/bin/env python3
"""Build a contact sheet of fetched logos, so each can be looked at before use."""
import os, sys, html
d = sys.argv[1]; out = sys.argv[2]
files = sorted(f for f in os.listdir(d) if f.endswith(".svg"))
cells = "\n".join(
    f'<figure><img src="{html.escape(f)}" alt="{html.escape(f)}">'
    f'<figcaption>{html.escape(f)} · {os.path.getsize(os.path.join(d,f))//1024}KB</figcaption></figure>'
    for f in files
)
open(out, "w").write(f"""<!doctype html><meta charset=utf-8><title>Brand logos</title>
<style>
 body{{font:14px system-ui;background:#faf7f2;color:#1a1a1a;margin:24px}}
 h1{{font-size:18px}}
 .grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:18px}}
 figure{{margin:0;border:1px solid #ddd6c9;background:#fff;padding:14px;text-align:center}}
 img{{max-width:100%;height:70px;object-fit:contain}}
 figcaption{{margin-top:10px;font-size:11px;color:#6b6257;word-break:break-all}}
</style>
<h1>{len(files)} logos fetched</h1><div class=grid>{cells}</div>""")
print(f"{len(files)} logos -> {out}")
