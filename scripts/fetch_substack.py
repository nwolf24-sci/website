#!/usr/bin/env python3
"""Pull posts from your Substack RSS feed into site/data/posts.json.

Runs automatically in GitHub Actions before each deploy. Uses only the
Python standard library. It never fails the build: if Substack can't be
reached, the existing posts.json is left as it is.

Local test with a saved feed:  python3 scripts/fetch_substack.py --file feed.xml
"""
import html
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "site" / "data" / "content.json"
OUT = ROOT / "site" / "data" / "posts.json"
NS_CONTENT = "{http://purl.org/rss/1.0/modules/content/}encoded"
MAX_POSTS = 200


def clean(text, limit=260):
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = re.sub(r"\s+", " ", html.unescape(text)).strip()
    if len(text) > limit:
        text = text[:limit].rsplit(" ", 1)[0].rstrip(",.;:") + "…"
    return text


def parse(xml_bytes):
    root = ET.fromstring(xml_bytes)
    posts = []
    for item in root.iter("item"):
        title = clean(item.findtext("title"), 300)
        link = (item.findtext("link") or "").strip()
        if not title or not link:
            continue
        date = None
        if item.findtext("pubDate"):
            try:
                date = parsedate_to_datetime(item.findtext("pubDate")).isoformat()
            except (TypeError, ValueError):
                pass
        image = ""
        enc = item.find("enclosure")
        if enc is not None and (enc.get("type") or "").startswith("image"):
            image = enc.get("url", "")
        body = item.findtext(NS_CONTENT) or ""
        if not image:
            m = re.search(r'<img[^>]+src="([^"]+)"', body)
            image = m.group(1) if m else ""
        excerpt = clean(item.findtext("description")) or clean(body)
        posts.append({"title": title, "link": link, "date": date,
                      "excerpt": excerpt, "image": image})
    return posts


def main():
    cfg = json.loads(CONTENT.read_text())
    base = (cfg.get("substackUrl") or "").rstrip("/")
    feed_url = base + "/feed"

    if "--file" in sys.argv:
        data = Path(sys.argv[sys.argv.index("--file") + 1]).read_bytes()
    else:
        if not base or "YOURNAME" in base:
            print("substackUrl not set in content.json; keeping sample posts.")
            return
        try:
            req = urllib.request.Request(feed_url, headers={"User-Agent": "Mozilla/5.0 (personal-site feed sync)"})
            data = urllib.request.urlopen(req, timeout=30).read()
        except Exception as exc:  # network trouble shouldn't break the deploy
            print(f"WARNING: couldn't fetch {feed_url}: {exc}. Keeping existing posts.")
            return

    try:
        fresh = parse(data)
    except ET.ParseError as exc:
        print(f"WARNING: feed wasn't valid XML ({exc}). Keeping existing posts.")
        return

    # Substack's feed only lists recent posts, so keep older ones we saw before.
    old = []
    if OUT.exists():
        old = [p for p in json.loads(OUT.read_text()).get("posts", []) if not p.get("sample")]
    seen = {p["link"] for p in fresh}
    merged = fresh + [p for p in old if p["link"] not in seen]
    merged.sort(key=lambda p: p.get("date") or "", reverse=True)

    OUT.write_text(json.dumps({
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": feed_url,
        "posts": merged[:MAX_POSTS],
    }, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote {len(merged[:MAX_POSTS])} posts ({len(fresh)} from the feed).")


if __name__ == "__main__":
    main()
