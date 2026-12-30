#!/usr/bin/env python3
"""Build The Data Pioneer website.

Usage:
  python3 _build/build.py                 # build the live site into the repo root
  python3 _build/build.py --drafts --out /tmp/preview   # preview, including drafts

Content lives in /content:
  content/themes.yml               the six research themes
  content/publications/*.md        one file per publication (files starting with "_" are templates)
Needs: pip install jinja2 markdown pyyaml
"""
import argparse, csv, datetime, io, json, math, re, shutil
from pathlib import Path

import markdown
import yaml
from jinja2 import Environment, FileSystemLoader, select_autoescape

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "_build"
CONTENT = ROOT / "content"

SITE = {
    "site_url": "https://thedatapioneer.in",
    "email": "thedatapioneer.team@gmail.com",
    "instagram": "https://www.instagram.com/thedata.pioneer/",
    "linkedin": "",  # add the LinkedIn link here when ready
    "cv": "/cv/Harsh-Vardhan-Tyagi-CV.pdf",  # put the CV PDF at cv/Harsh-Vardhan-Tyagi-CV.pdf
    "author_cite": "Harsh Vardhan Tyagi",
}
NAV = [
    {"key": "research", "label": "My Research", "href": "/research/"},
    {"key": "publications", "label": "Reports & Articles", "href": "/publications/"},
    {"key": "data", "label": "Maps & Data", "href": "/data/"},
    {"key": "projects", "label": "Projects", "href": "/projects/"},
    {"key": "about", "label": "About", "href": "/about/"},
]
TYPES = {
    "report": {"label": "Research report", "plural": "Research reports", "word": "report"},
    "article": {"label": "Article & analysis", "plural": "Articles & analysis", "word": "article"},
    "visual": {"label": "Visual story", "plural": "Visual stories", "word": "story"},
    "brief": {"label": "Research brief", "plural": "Research briefs", "word": "brief"},
}
STATIC_FILES = ["CNAME", ".nojekyll", "googled033f3e495d04854.html", "favicon.ico", "favicon.svg", "favicon-16x16.png", "favicon-32x32.png", "favicon-48x48.png", "favicon-96x96.png", "favicon-144x144.png",
                "apple-touch-icon.png", "icon-192.png", "icon-512.png", "site.webmanifest", "og-image.png",
                "logo-lockup.svg", "logo-lockup-white.svg", "logo-mark.svg", "logo-mark-white.svg"]
STATIC_DIRS = ["files", "images", "cv"]


def read_front(path):
    text = path.read_text(encoding="utf-8")
    m = re.match(r"^---\s*\n(.*?)\n---\s*\n?(.*)$", text, re.S)
    if not m:
        raise SystemExit(f"{path.name}: missing front matter between --- lines")
    return yaml.safe_load(m.group(1)) or {}, m.group(2)


def fmt_date(d):
    return f"{d.day} {d.strftime('%b %Y')}"


def load(include_drafts, include_templates=False):
    themes = yaml.safe_load((CONTENT / "themes.yml").read_text(encoding="utf-8"))
    tmap = {t["slug"]: t for t in themes}
    pubs = []
    for f in sorted((CONTENT / "publications").glob("*.md")):
        meta, body = read_front(f)
        is_template = f.name.startswith("_")
        if is_template and not include_templates:
            continue
        draft = bool(meta.get("draft")) or is_template
        if draft and not include_drafts:
            continue
        slug = meta.get("slug") or f.stem.lstrip("_")
        ptype = meta.get("type", "article")
        if ptype not in TYPES:
            raise SystemExit(f"{f.name}: type must be one of {', '.join(TYPES)}")
        theme = meta.get("theme") or ""
        if theme and theme not in tmap:
            raise SystemExit(f"{f.name}: theme '{theme}' is not in content/themes.yml")
        d = meta.get("date")
        if isinstance(d, str):
            d = datetime.date.fromisoformat(d)
        if not isinstance(d, datetime.date):
            raise SystemExit(f"{f.name}: date must look like 2026-12-14")
        words = len(re.findall(r"\w+", re.sub(r"\]\([^)]*\)|<[^>]+>", " ", body)))  # count words, not links or chart markup
        html = markdown.markdown(body, extensions=["extra", "sane_lists"])
        p = {
            "slug": slug, "title": meta["title"], "summary": meta.get("summary", ""),
            "author": meta.get("author", "Harsh Vardhan Tyagi"), "date": d, "date_label": meta.get("date_label") or fmt_date(d),
            "type": ptype, "type_label": meta.get("type_label") or TYPES[ptype]["label"], "publisher": meta.get("publisher") or "", "type_word": TYPES[ptype]["word"],
            "theme": theme, "theme_name": tmap[theme]["name"] if theme else "",
            "theme_short": tmap[theme]["label"].split("/")[-1].strip() if theme else "",
            "findings": meta.get("findings") or [], "data": meta.get("data") or [],
            "pdf": meta.get("pdf") or "", "cover": meta.get("cover") or "", "cover_alt": meta.get("cover_alt") or "",
            "featured": bool(meta.get("featured")), "draft": draft,
            "minutes": max(1, math.ceil(words / 230)), "html": html,
            "pages": meta.get("pages") or 0, "charts": html.count('class="dchart'),
            "highlight": meta.get("highlight") or [], "highlight_note": meta.get("highlight_note") or "",
            "pub_header": meta.get("pub_header") or {},  # optional: cover image, download and details in the header
            "companion": meta.get("companion") or "", "brief_pdf": meta.get("brief_pdf") or "",
            "sources_short": meta.get("sources_short") or ", ".join(dict.fromkeys(
                d["name"].split(",")[0].strip() for d in (meta.get("data") or []) if d.get("name"))),
        }
        end = "" if p["title"].rstrip()[-1:] in ".?!" else "."
        p["cite"] = f"{meta.get('cite_author') or SITE['author_cite']} ({d.year}). {p['title']}{end} The Data Pioneer. {SITE['site_url']}/publications/{slug}/"
        pubs.append(p)
    pubs.sort(key=lambda p: (p["date"], p["featured"]), reverse=True)
    titles = {p["slug"]: p["title"] for p in pubs}
    for p in pubs:  # a brief names the full article it shortens
        p["companion_title"] = titles.get(p["companion"], "")
        if p["highlight"]:
            top = max(float(h["value"]) for h in p["highlight"]) or 1
            for h in p["highlight"]:
                h["w"] = round(100 * float(h["value"]) / top, 1)
    for t in themes:
        t["count"] = sum(1 for p in pubs if p["theme"] == t["slug"])
    return themes, pubs


def write_census_downloads(census, folder):
    """The table behind the state explorer, as CSV and JSON."""
    folder.mkdir(parents=True, exist_ok=True)
    cols = [("State or UT", "name"), ("Type", "type"), ("Population", "pop"), ("Males", "male"), ("Females", "female"),
            ("Scheduled Castes", "sc"), ("Scheduled Tribes", "st"), ("All others (OBC + General)", "others"),
            ("Share of India (%)", "share"), ("Rank by population", "rank"), ("Districts (2011)", "districts"),
            ("Literacy rate, age 7+ (%)", "literacy"), ("Sex ratio (F per 1000 M)", "sex_ratio"),
            ("Child sex ratio, age 0-6", "child_sex_ratio"), ("Urban population (%)", "urban_pct"),
            ("Work participation rate (%)", "wpr"), ("Households", "households"), ("Area (sq km)", "area"),
            ("Density (per sq km)", "density"), ("Note", "note")]
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow([c[0] for c in cols])
    for s in sorted(census["states"], key=lambda x: x["name"]):
        w.writerow([s.get(k, "") for _, k in cols])
    india = dict(census["india"], name="India", type="Country", share=100, rank="", note="")
    w.writerow([india.get(k, "") for _, k in cols])
    w.writerow([])
    w.writerow(["Source: " + census["meta"]["source"] + ". " + census["meta"]["compiled_from"] + ". Compiled by The Data Pioneer (thedatapioneer.in)."])
    (folder / "census-2011-states-and-uts.csv").write_text(buf.getvalue(), encoding="utf-8")
    (folder / "census-2011-states-and-uts.json").write_text(json.dumps(census, ensure_ascii=False, indent=1), encoding="utf-8")


LIT_BREAKS = [(65, "#DCEFEA"), (70, "#A9D6CC"), (75, "#6FB8A9"), (85, "#3A9585"), (101, "#135A52")]


def hero_data(census, india_map):
    """Real Census 2011 figures for the homepage hero."""
    states = census["states"]
    india = census["india"]
    by_slug = {s["slug"]: s for s in states}
    def lit_colour(v):
        for limit, colour in LIT_BREAKS:
            if v < limit:
                return colour
        return LIT_BREAKS[-1][1]
    paths = []
    for p in india_map["paths"]:
        st = by_slug.get(p["slug"])
        paths.append({"d": p["d"], "name": p["name"], "fill": lit_colour(st["literacy"]) if st else "#E6E3DC",
                      "lit": st["literacy"] if st else None})
    lit = sorted(states, key=lambda s: s["literacy"])
    return {
        "viewBox": india_map["viewBox"], "outline": india_map["outline"], "paths": paths,
        "legend": [("Below 65%", LIT_BREAKS[0][1]), ("65–70%", LIT_BREAKS[1][1]), ("70–75%", LIT_BREAKS[2][1]),
                   ("75–85%", LIT_BREAKS[3][1]), ("85% and above", LIT_BREAKS[4][1])],
        "lit_low": lit[0], "lit_high": lit[-1],
        "india": india,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(ROOT))
    ap.add_argument("--drafts", action="store_true")
    ap.add_argument("--templates", action="store_true", help="also show the _template files (layout testing)")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    themes, pubs = load(a.drafts, a.templates)

    env = Environment(loader=FileSystemLoader(BUILD / "templates"), autoescape=select_autoescape(["html", "svg"]),
                      trim_blocks=True, lstrip_blocks=True)
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5, minutes=30)))
    # Download CV links appear only once the PDF is in the repo
    if not (ROOT / SITE["cv"].lstrip("/")).exists():
        SITE["cv"] = ""
    base = dict(SITE, nav=NAV, year=now.year, version=now.strftime("%Y%m%d%H%M"), themes=themes, types=TYPES)

    pages = []  # (path, template, context)

    def page(path, template, title, description, active="", **ctx):
        pages.append(path)
        c = dict(base, path=path, active=active, page_title=title, description=description, **ctx)
        html = env.get_template(template).render(**c)
        target = out / path.strip("/") / "index.html" if path.endswith("/") else out / path.strip("/")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(html, encoding="utf-8")

    # Remove old generated publication and theme folders so deleted posts disappear
    for folder in ["publications", "research"]:
        if (out / folder).exists():
            shutil.rmtree(out / folder)

    featured = next((p for p in pubs if p["featured"]), None)
    hero = hero_data(json.loads((CONTENT / "data" / "census2011_states.json").read_text(encoding="utf-8")),
                     json.loads((BUILD / "data" / "india_states_map.json").read_text(encoding="utf-8")))
    page("/", "home.html", "The Data Pioneer — India, understood through evidence.",
         "Research and data intelligence on public policy, livelihoods and development in India, by Harsh Vardhan Tyagi.",
         latest=pubs[:3], featured=featured, hero=hero)
    page("/research/", "research.html", "Research themes — The Data Pioneer",
         "Six research themes: public policy, livelihoods, tribal and rural development, education, health and environment.", "research")
    for t in themes:
        page(f"/research/{t['slug']}/", "theme.html", f"{t['name']} — The Data Pioneer", t["intro"], "research",
             t=t, pubs=[p for p in pubs if p["theme"] == t["slug"]])
    page("/publications/", "publications.html", "Reports & Articles — The Data Pioneer",
         "Research reports, articles, visual stories and research briefs on India's development.", "publications", pubs=pubs)
    for p in pubs:
        related = [r for r in pubs if r is not p and p["theme"] and r["theme"] == p["theme"]][:3]
        if not related:
            related = [r for r in pubs if r is not p][:3]
        page(f"/publications/{p['slug']}/", "publication.html", f"{p['title']} — The Data Pioneer",
             p["summary"] or p["title"], "publications", p=p, related=related, og_type="article",
             og_image=p["cover"] or None)
    census = json.loads((CONTENT / "data" / "census2011_states.json").read_text(encoding="utf-8"))
    india_map = json.loads((BUILD / "data" / "india_states_map.json").read_text(encoding="utf-8"))
    census_json = json.dumps(census, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    page("/data/", "data.html", "Maps & Data: India state explorer, Census 2011 — The Data Pioneer",
         "Click any state or union territory of India to see Census 2011 population, SC and ST population, districts, "
         "literacy, sex ratio and the five most populous districts.", "data",
         census=census, census_json=census_json, india_map=india_map)
    write_census_downloads(census, out / "data")
    # 3D map for the home page: state shapes with population and literacy
    cs = {x["slug"]: x for x in census["states"]}
    map3d = {"viewBox": india_map["viewBox"], "w": india_map.get("w", 760), "h": india_map.get("h", 865),
             "states": [{"slug": m["slug"], "name": m["name"], "d": m["d"], "code": m.get("code", ""),
                         "pop": cs[m["slug"]]["pop"], "lit": cs[m["slug"]]["literacy"]}
                        for m in india_map["paths"] if m["slug"] in cs]}
    (out / "data" / "india-3d.json").write_text(json.dumps(map3d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    page("/projects/", "projects.html", "Projects — The Data Pioneer",
         "Data tools and research projects by Harsh Vardhan Tyagi, built on official Indian datasets.", "projects")
    page("/methods/", "methods.html", "Methods — The Data Pioneer",
         "How The Data Pioneer sources, checks and explains official data.", "methods")
    page("/about/", "about.html", "About — The Data Pioneer",
         "About The Data Pioneer and its researcher, Harsh Vardhan Tyagi.", "about")
    page("/contact/", "contact.html", "Contact — The Data Pioneer",
         "Get in touch for research collaborations and data enquiries.", "contact")
    page("/404.html", "404.html", "Page not found — The Data Pioneer", "Page not found.")

    # Assets
    (out / "assets").mkdir(exist_ok=True)
    for f in (BUILD / "assets").iterdir():
        if f.is_dir():
            shutil.copytree(f, out / "assets" / f.name, dirs_exist_ok=True)
        else:
            shutil.copy2(f, out / "assets" / f.name)
    if out.resolve() != ROOT.resolve():
        for name in STATIC_FILES:
            if (ROOT / name).exists():
                shutil.copy2(ROOT / name, out / name)
        for d in STATIC_DIRS:
            if (ROOT / d).exists():
                shutil.copytree(ROOT / d, out / d, dirs_exist_ok=True)

    # Sitemap and robots
    today = now.date().isoformat()
    urls = [p for p in pages if p != "/404.html"]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += [f"  <url><loc>{SITE['site_url']}{u}</loc><lastmod>{today}</lastmod></url>" for u in urls]
    sm.append("</urlset>")
    (out / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
    (out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /_build/\nSitemap: {SITE['site_url']}/sitemap.xml\n", encoding="utf-8")
    print(f"Built {len(pages)} pages ({len(pubs)} publications{', drafts included' if a.drafts else ''}) into {out}")


if __name__ == "__main__":
    main()
