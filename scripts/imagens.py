#!/usr/bin/env python3
"""As fotografias do site a partir do Instagram da ÚNICA (content/fotos.json), sem filtros: só o recorte (sem as
barras pretas dos reels nem os textos por cima) e as versões web.

Cada entrada: {"id", "src" (ficheiro em _cliente/instagram/), "t" (segundos, se o src for um vídeo),
               "r" (proporção, ex. "4:5"), "fx", "fy" (centro do recorte, 0–1), "z" (aproximação, ≥ 1),
               "caixa" ([x0, y0, x1, y1] em 0–1: a zona útil, antes de recortar), "alt"}
Escreve assets/img/<id>-<largura>.webp (+ .jpg da maior, para as partilhas) e content/imagens.json.

    python3 -I scripts/imagens.py            todas (só as que mudaram)
    python3 -I scripts/imagens.py --folha    e uma folha de contacto em _cliente/capturas/fotos.jpg"""
import hashlib, json, os, subprocess, sys
sys.path.append('/Users/renatovalente/Library/Python/3.9/lib/python/site-packages')
from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
IG = os.path.join(RAIZ, '_cliente', 'instagram')
QUADROS = os.path.join(RAIZ, 'media', 'quadros')
SAIDA = os.path.join(RAIZ, 'assets', 'img')
os.makedirs(QUADROS, exist_ok=True)
os.makedirs(SAIDA, exist_ok=True)
LARGURAS = (360, 720, 1080)

fotos = json.load(open(os.path.join(RAIZ, 'content', 'fotos.json')))['fotos']
destino_json = os.path.join(RAIZ, 'content', 'imagens.json')
antigo = json.load(open(destino_json)) if os.path.exists(destino_json) else {}


def fonte(f):
    src = os.path.join(IG, f['src'])
    if not src.endswith('.mp4'):
        return Image.open(src).convert('RGB')
    q = os.path.join(QUADROS, f"{os.path.basename(src)[:-4]}_{f['t']}.png")
    if not os.path.exists(q):
        subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-ss', str(f['t']), '-i', src, '-frames:v', '1', q], check=True)
    return Image.open(q).convert('RGB')


def recorte(im, f):
    W, H = im.size
    x0, y0, x1, y1 = f.get('caixa', [0, 0, 1, 1])
    im = im.crop((round(x0 * W), round(y0 * H), round(x1 * W), round(y1 * H)))
    W, H = im.size
    a, b = (int(v) for v in f.get('r', '4:5').split(':'))
    alvo = a / b
    if W / H > alvo:
        h = H
        w = h * alvo
    else:
        w = W
        h = w / alvo
    z = max(1.0, float(f.get('z', 1)))
    w, h = w / z, h / z
    cx, cy = f.get('fx', 0.5) * W, f.get('fy', 0.5) * H
    left = min(max(0, cx - w / 2), W - w)
    top = min(max(0, cy - h / 2), H - h)
    return im.crop((round(left), round(top), round(left + w), round(top + h)))


novo = {}
for f in fotos:
    chave = hashlib.sha1(json.dumps(f, sort_keys=True).encode()).hexdigest()[:10]
    feito = antigo.get(f['id'])
    if feito and feito.get('chave') == chave and all(os.path.exists(os.path.join(SAIDA, f"{f['id']}-{w}.webp")) for w in feito['larguras']):
        novo[f['id']] = feito
        continue
    im = recorte(fonte(f), f)
    larguras = [w for w in LARGURAS if w <= im.width] or [im.width]
    if im.width > larguras[-1] and im.width < LARGURAS[-1]:
        larguras.append(im.width)
    for w in larguras:
        h = round(im.height * w / im.width)
        p = im.resize((w, h), Image.LANCZOS)
        p.save(os.path.join(SAIDA, f"{f['id']}-{w}.webp"), 'WEBP', quality=80, method=6)
    maior = larguras[-1]
    im.resize((maior, round(im.height * maior / im.width)), Image.LANCZOS).save(os.path.join(SAIDA, f"{f['id']}-{maior}.jpg"), 'JPEG', quality=82, optimize=True, progressive=True)
    novo[f['id']] = {'larguras': larguras, 'w': maior, 'h': round(im.height * maior / im.width), 'chave': chave}
    print('ok', f['id'], im.size, larguras)

json.dump(novo, open(destino_json, 'w'), indent=1, ensure_ascii=False)
# apaga as versões de fotografias que já não estão na lista
validos = {f"{i}-{w}" for i, m in novo.items() for w in m['larguras']}
for n in os.listdir(SAIDA):
    base = n.rsplit('.', 1)[0]
    if base not in validos:
        os.remove(os.path.join(SAIDA, n))
print(len(novo), 'fotografias')

if '--folha' in sys.argv:
    cel, cols = 220, 8
    alt = int(cel * 1.25) + 18
    ids = [f['id'] for f in fotos]
    rows = (len(ids) + cols - 1) // cols
    folha = Image.new('RGB', (cols * cel, rows * alt), 'white')
    d = ImageDraw.Draw(folha)
    fnt = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 12)
    for i, n in enumerate(ids):
        m = novo[n]
        im = Image.open(os.path.join(SAIDA, f"{n}-{m['larguras'][0]}.webp"))
        im.thumbnail((cel - 6, alt - 22))
        x, y = (i % cols) * cel, (i // cols) * alt
        folha.paste(im, (x + (cel - im.width) // 2, y + 2))
        d.text((x + 3, y + alt - 16), n[:30], fill='black', font=fnt)
    os.makedirs(os.path.join(RAIZ, '_cliente', 'capturas'), exist_ok=True)
    folha.save(os.path.join(RAIZ, '_cliente', 'capturas', 'fotos.jpg'), quality=82)
    print('folha', folha.size)
