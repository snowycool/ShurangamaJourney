"""Package the sample for offline viewing in a single HTML file."""
import base64
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
def inline_asset(match):
    path = root / match[0]
    mime = {'.mp3': 'audio/mpeg', '.webp': 'image/webp'}[path.suffix]
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')

def pack(target):
    html = (root / 'index.html').read_text(encoding='utf-8')
    style = (root / 'style.css').read_text(encoding='utf-8')
    html = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + style + '</style>')
    html = re.sub(r'assets/[\w.-]+', inline_asset, html)
    html = re.sub(r'<script src="([\w.-]+)"></script>',
                  lambda m: '<script>\n' + (root / m[1]).read_text(encoding='utf-8') + '\n</script>', html)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html, encoding='utf-8')
    print(f'{target} ({target.stat().st_size:,} bytes)')

if __name__ == '__main__':
    pack(Path(sys.argv[1]))
