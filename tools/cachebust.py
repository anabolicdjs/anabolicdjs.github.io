#!/usr/bin/env python3
# Run by the Pages workflow: gives every local css/js/img reference in index.html a
# ?v=<content hash>, so a changed file gets a new URL past GitHub's 10 minute cache.
import hashlib
import re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
page = root / "index.html"


def bust(m):
    path = m.group(2)
    file = root / path
    if not file.is_file():
        return m.group(0)
    v = hashlib.sha256(file.read_bytes()).hexdigest()[:10]
    return f'{m.group(1)}{path}?v={v}"'


html = page.read_text()
html = re.sub(r'(")((?:css|js|img)/[^"?#]+)"', bust, html)
page.write_text(html)
