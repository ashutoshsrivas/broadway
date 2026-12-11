#!/usr/bin/env python3
"""
Fetch brand wordmarks from Wikimedia Commons.

Why Commons: a plain typographic wordmark carries no copyright in most
jurisdictions (Commons tags these PD-textlogo), so these files can be used
without a licence. The trademark is a separate matter, and showing a house's
mark beside the frames of that house which the shop genuinely sells is
nominative use -- it is how a customer knows whose frames they are looking
at, which is the point of the request.

Downloaded SVGs are stripped of anything executable before being saved. They
are rendered through <img>, where scripts cannot run anyway, but a file that
arrived over the network should not be trusted to stay in that element.
"""
import json, re, sys, os, urllib.parse, urllib.request

UA = "BroadwayOpticiansLogoFetcher/1.0 (brand logos for an optician's catalogue)"
API = "https://commons.wikimedia.org/w/api.php"
OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/logos"

# slug -> what to search Commons for.
BRANDS = {
 "zegna":"Ermenegildo Zegna logo","kuboraum":"Kuboraum logo","dolcegabbana":"Dolce Gabbana logo",
 "saint-laurent":"Yves Saint Laurent logo","versace":"Versace logo","burberry":"Burberry logo",
 "michael-kors":"Michael Kors logo","bottega-veneta":"Bottega Veneta logo","dita":"DITA Eyewear logo",
 "jimmy-choo":"Jimmy Choo logo","tory-burch":"Tory Burch logo","balenciaga":"Balenciaga logo",
 "miu-miu":"Miu Miu logo","roberto-cavalli":"Roberto Cavalli logo","philipp-plein":"Philipp Plein logo",
 "valentino":"Valentino logo","celine":"Celine logo","loewe":"Loewe logo","jacquemus":"Jacquemus logo",
 "chopard":"Chopard logo","chloe":"Chloe fashion logo","alexander-mcqueen":"Alexander McQueen logo",
 "salvatore-ferragamo":"Salvatore Ferragamo logo","emporio-armani":"Emporio Armani logo",
 "tag-heuer":"TAG Heuer logo","cutler-gross":"Cutler and Gross logo","tiffany-co":"Tiffany and Co logo",
 "vysen":"Vysen logo",
}

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()

def search(term):
    q = urllib.parse.urlencode({
        "action":"query","format":"json","generator":"search",
        "gsrsearch": f"{term} filetype:drawing", "gsrnamespace":"6", "gsrlimit":"12",
        "prop":"imageinfo","iiprop":"url|size",
    })
    data = json.loads(get(f"{API}?{q}").decode("utf-8", "replace"))
    pages = (data.get("query") or {}).get("pages") or {}
    out = []
    for p in pages.values():
        info = (p.get("imageinfo") or [{}])[0]
        url = info.get("url") or ""
        if url.lower().endswith(".svg"):
            out.append((p.get("title",""), url))
    return out

def score(title, term):
    t = title.lower()
    s = 0
    for w in re.findall(r"[a-z]+", term.lower()):
        if w in t: s += 3
    if "logo" in t: s += 2
    for bad in ("award","store","building","museum","font","map","flag","sign "):
        if bad in t: s -= 4
    return s

SCRIPTY = re.compile(rb"<script\b.*?</script>|<foreignObject\b.*?</foreignObject>|\son\w+\s*=\s*\"[^\"]*\"|\son\w+\s*=\s*'[^']*'", re.I | re.S)

def clean(svg: bytes) -> bytes:
    svg = SCRIPTY.sub(b"", svg)
    svg = re.sub(rb"(href|xlink:href)\s*=\s*([\"'])\s*javascript:[^\"']*\2", b"", svg, flags=re.I)
    return svg

os.makedirs(OUT, exist_ok=True)
ok, bad = [], []
for slug, term in BRANDS.items():
    try:
        cands = search(term)
        if not cands:
            bad.append((slug, "nothing on Commons")); continue
        title, url = max(cands, key=lambda c: score(c[0], term))
        if score(title, term) < 3:
            bad.append((slug, f"best match looked wrong: {title}")); continue
        data = clean(get(url))
        if b"<svg" not in data[:2000]:
            bad.append((slug, "not an svg")); continue
        with open(os.path.join(OUT, f"{slug}.svg"), "wb") as f:
            f.write(data)
        ok.append((slug, title, len(data)))
        print(f"OK   {slug:22} {title}", flush=True)
    except Exception as e:
        bad.append((slug, str(e)[:60])); print(f"FAIL {slug:22} {e}", flush=True)

print(f"\n{len(ok)} fetched, {len(bad)} not")
for slug, why in bad: print(f"  missing {slug}: {why}")
