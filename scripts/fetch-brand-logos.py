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
import json, re, sys, os, time, urllib.parse, urllib.request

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

def get(url, tries=6):
    """Commons throttles hard; back off and come back rather than give up."""
    delay = 15
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == tries - 1:
                raise
            print(f"     throttled, waiting {delay}s", flush=True)
            time.sleep(delay)
            delay = min(delay * 2, 120)
    raise RuntimeError("unreachable")

def search(term):
    """Titles of SVG files on Commons matching the term."""
    q = urllib.parse.urlencode({
        "action":"query","format":"json","list":"search",
        "srsearch": term, "srnamespace":"6", "srlimit":"20",
    })
    data = json.loads(get(f"{API}?{q}").decode("utf-8", "replace"))
    hits = (data.get("query") or {}).get("search") or []
    return [h["title"] for h in hits if h.get("title","").lower().endswith(".svg")]

def file_url(title):
    q = urllib.parse.urlencode({
        "action":"query","format":"json","titles":title,"prop":"imageinfo","iiprop":"url",
    })
    data = json.loads(get(f"{API}?{q}").decode("utf-8", "replace"))
    for page in ((data.get("query") or {}).get("pages") or {}).values():
        info = (page.get("imageinfo") or [{}])[0]
        if info.get("url"): return info["url"]
    return None

def score(title, term):
    t = title.lower()
    s = 0
    for w in re.findall(r"[a-z]+", term.lower()):
        if w in t: s += 3
    if "logo" in t: s += 2
    for bad in ("award","store","building","museum","font","map","flag","sign ",
                "jeans","home","beauty","parfum","hotel","collection","group"):
        if bad in t: s -= 5
    if "old" in t or "former" in t: s -= 2   # prefer the mark in use today
    if "wordmark" in t or "text" in t: s += 1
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
        dest = os.path.join(OUT, f"{slug}.svg")
        if os.path.exists(dest) and os.path.getsize(dest) > 200:
            ok.append((slug, "already had it", os.path.getsize(dest)))
            print(f"SKIP {slug:22} already fetched", flush=True)
            continue
        time.sleep(4)   # Commons asks for a civil pace; 429 otherwise
        titles = search(term)
        if not titles:
            bad.append((slug, "nothing on Commons")); continue
        title = max(titles, key=lambda t: score(t, term))
        if score(title, term) < 5:
            bad.append((slug, f"best match looked wrong: {title}")); continue
        time.sleep(0.8)
        url = file_url(title)
        if not url:
            bad.append((slug, "no file url")); continue
        data = clean(get(url))
        if b"<svg" not in data[:2000]:
            bad.append((slug, "not an svg")); continue
        with open(dest, "wb") as f:
            f.write(data)
        ok.append((slug, title, len(data)))
        print(f"OK   {slug:22} {title}", flush=True)
    except Exception as e:
        bad.append((slug, str(e)[:60])); print(f"FAIL {slug:22} {e}", flush=True)

print(f"\n{len(ok)} fetched, {len(bad)} not")
for slug, why in bad: print(f"  missing {slug}: {why}")
