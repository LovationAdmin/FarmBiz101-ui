# Downloads the 3D Fluent Emoji (Microsoft, MIT) for each drawing the app
# uses and stores them as small WebP files in public/pictos/<name>.webp.
# Run: python3 scripts/pictos3d.py   (needs network and Pillow)
import io, re, sys, urllib.request, urllib.parse
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'pictos'
SIZE = 96  # 2x of the largest common display size (48 px)
BASE = 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/'
# Folder names that do not follow "Kebab case" -> "Sentence case".
FOLDERS = {'keycap-1': 'Keycap 1', 'see-no-evil-monkey': 'See-no-evil monkey'}

def names():
    src = (ROOT / 'src' / 'lib' / 'pictos.ts').read_text()
    m = re.search(r'PICTO_NAMES = \[(.*?)\]', src, re.S)
    return re.findall(r"'([a-z0-9-]+)'", m.group(1))

def get(url):
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            return r.read()
    except Exception:
        return None

def fetch(name):
    folder = FOLDERS.get(name) or name.replace('-', ' ').capitalize()
    snake = folder.lower().replace(' ', '_').replace(':', '')
    q = urllib.parse.quote(folder)
    for path in (f'{q}/3D/{snake}_3d.png', f'{q}/Default/3D/{snake}_3d_default.png'):
        data = get(BASE + path)
        if data:
            return data
    return None

OUT.mkdir(parents=True, exist_ok=True)
missing = []
for n in names():
    target = OUT / f'{n}.webp'
    if target.exists():
        continue
    data = fetch(n)
    if not data:
        missing.append(n)
        continue
    im = Image.open(io.BytesIO(data)).convert('RGBA').resize((SIZE, SIZE), Image.LANCZOS)
    im.save(target, 'WEBP', quality=82, method=6)
print('missing:', missing)
total = sum(f.stat().st_size for f in OUT.glob('*.webp'))
print(len(list(OUT.glob('*.webp'))), 'files,', total // 1024, 'KB')
