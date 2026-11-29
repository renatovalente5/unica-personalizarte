#!/usr/bin/env python3
"""As versões web das fotografias do site (corre no GitHub Actions, antes do src/build.mjs).

Lê:
  media/fotos/<nome>.jpg   a biblioteca (o painel carrega lá as novas; cada uma tem de estar em
                           content/fotos.json, com a descrição e o ponto de foco)

Escreve em .cache/imagens/ (fica entre publicações: cada ficheiro leva no nome um resumo do original,
por isso só se refaz o que mudou), e o src/build.mjs copia-as para _site/assets/img/:
  <nome>-<resumo>-<largura>.webp   nas larguras que a fotografia aguenta (nunca se aumenta)
  <nome>-<resumo>-<largura>.jpg    a maior, para os cartões de partilha (WhatsApp, Facebook)
  miniatura-<nome>.webp            320 px, as grelhas do PAINEL
  grande-<nome>.webp               1024 px, a janela de cada fotografia no PAINEL
  manifesto.json                   {fotos: {nome: {resumo, larguras, largura, altura}}}

    python3 scripts/imagens.py              # faz o que falta
    python3 scripts/imagens.py --verificar  # só confere que content/fotos.json e media/fotos/ batem certo
(No Mac, o Pillow está no python3 do sistema, nas bibliotecas do utilizador: sem o -I.)"""
import hashlib
import json
import os
import sys

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FOTOS = os.path.join(RAIZ, 'media', 'fotos')
INDICE = os.path.join(RAIZ, 'content', 'fotos.json')
CACHE = os.path.join(RAIZ, '.cache', 'imagens')

LARGURAS = [360, 720, 1080]
QUALIDADE_WEBP = 80
QUALIDADE_JPG = 82
PAINEL = {'miniatura': 320, 'grande': 1024}
VERSAO = f'v1-{LARGURAS}-{QUALIDADE_WEBP}-{QUALIDADE_JPG}'


def resumo(caminho, extra=''):
    h = hashlib.sha256((VERSAO + extra).encode())
    with open(caminho, 'rb') as f:
        h.update(f.read())
    return h.hexdigest()[:10]


def anotar(nivel, texto):
    """No GitHub Actions, a mensagem vai também como anotação: é o que o painel lê para dizer porque é
    que a publicação parou (o título é o ecrã, antes dos dois pontos)."""
    if os.environ.get('GITHUB_ACTIONS') != 'true':
        return
    dados = lambda t: t.replace('%', '%25').replace('\r', '%0D').replace('\n', '%0A')
    titulo, _, resto = texto.partition(': ')
    if resto:
        print(f'::{nivel} title={dados(titulo).replace(":", "%3A").replace(",", "%2C")}::{dados(resto)}')
    else:
        print(f'::{nivel}::{dados(texto)}')


def verificar():
    """→ (erros, avisos). Uma fotografia sem descrição pára (o site não a pode mostrar sem o texto
    alternativo); uma descrição sem fotografia só avisa (o gerador nunca a usa)."""
    indice = json.load(open(INDICE, encoding='utf-8'))
    ficheiros = {os.path.splitext(f)[0] for f in os.listdir(FOTOS) if f.lower().endswith('.jpg')}
    erros, avisos = [], []
    for nome in sorted(ficheiros - set(indice)):
        erros.append(f'Fotografias: a fotografia «{nome}» não tem descrição (texto alternativo) em content/fotos.json')
    for nome in sorted(set(indice) - ficheiros):
        avisos.append(f'Fotografias: a descrição de «{nome}» não tem fotografia em media/fotos/')
    for nome, d in indice.items():
        if nome in ficheiros and not (d.get('alt') or '').strip():
            erros.append(f'Fotografias: a fotografia «{nome}» não tem descrição (texto alternativo)')
    return erros, avisos


def guardar(im, destino, formato):
    if os.path.exists(destino):
        return
    tmp = destino + '.tmp'
    if formato == 'webp':
        im.save(tmp, 'WEBP', quality=QUALIDADE_WEBP, method=6)
    else:
        im.save(tmp, 'JPEG', quality=QUALIDADE_JPG, optimize=True, progressive=True)
    os.replace(tmp, destino)


def versoes(nome, origem, Image, ImageOps):
    h = resumo(origem)
    im = None
    dados = None
    marca = os.path.join(CACHE, f'{nome}-{h}.json')
    if os.path.exists(marca):
        dados = json.load(open(marca))
        if all(os.path.exists(os.path.join(CACHE, f)) for f in dados['ficheiros']):
            return dados
    im = ImageOps.exif_transpose(Image.open(origem)).convert('RGB')
    larguras = [w for w in LARGURAS if w < im.width] + ([im.width] if im.width <= LARGURAS[-1] else [LARGURAS[-1]])
    larguras = sorted(set(larguras))
    ficheiros = []
    for w in larguras:
        alto = round(im.height * w / im.width)
        reduzida = im if w == im.width else im.resize((w, alto), Image.LANCZOS)
        f = f'{nome}-{h}-{w}.webp'
        guardar(reduzida, os.path.join(CACHE, f), 'webp')
        ficheiros.append(f)
    maior = larguras[-1]
    alto = round(im.height * maior / im.width)
    f = f'{nome}-{h}-{maior}.jpg'
    guardar(im if maior == im.width else im.resize((maior, alto), Image.LANCZOS), os.path.join(CACHE, f), 'jpg')
    ficheiros.append(f)
    # as do painel: nome fixo de propósito (o painel só sabe o nome da fotografia, e uma fotografia nova tem
    # sempre um nome novo: o conteúdo de um nome nunca muda). Refazem-se se o original mudar.
    for tipo, lado in PAINEL.items():
        f = f'{tipo}-{nome}.webp'
        destino = os.path.join(CACHE, f)
        if os.path.exists(destino):
            os.remove(destino)
        p = im.copy()
        p.thumbnail((lado, lado), Image.LANCZOS)
        guardar(p, destino, 'webp')
        ficheiros.append(f)
    dados = {'resumo': h, 'larguras': larguras, 'largura': maior, 'altura': alto, 'ficheiros': ficheiros}
    with open(marca, 'w') as fh:
        json.dump(dados, fh)
    return dados


def principal():
    erros, avisos = verificar()
    for a in avisos:
        print(f'  ! {a}', file=sys.stderr)
        anotar('warning', a)
    if erros:
        print('\n'.join(erros), file=sys.stderr)
        for e in erros[:10]:
            anotar('error', e)
        sys.exit(1)
    if '--verificar' in sys.argv:
        print('fotografias conferidas:', len(json.load(open(INDICE, encoding='utf-8'))))
        return
    from PIL import Image, ImageOps
    os.makedirs(CACHE, exist_ok=True)
    manifesto = {'fotos': {}}
    for f in sorted(os.listdir(FOTOS)):
        nome, ext = os.path.splitext(f)
        if ext.lower() != '.jpg':
            continue
        manifesto['fotos'][nome] = versoes(nome, os.path.join(FOTOS, f), Image, ImageOps)
    # tira da cache o que já não é de nenhuma fotografia de agora (trocadas ou apagadas)
    vivos = {'manifesto.json'}
    for nome, d in manifesto['fotos'].items():
        vivos.update(d['ficheiros'])
        vivos.add(f'{nome}-{d["resumo"]}.json')
    for f in os.listdir(CACHE):
        if f not in vivos:
            os.remove(os.path.join(CACHE, f))
    with open(os.path.join(CACHE, 'manifesto.json'), 'w', encoding='utf-8') as fh:
        json.dump(manifesto, fh, ensure_ascii=False, indent=1)
    print(f'imagens: {len(manifesto["fotos"])} fotografias')


if __name__ == '__main__':
    principal()
