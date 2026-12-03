#!/usr/bin/env python3
"""A fonte das runas PRÓPRIAS de Hᴀᴛᴇ Cʏᴄʟᴇ (03/11/2026, pedido do autor), "Hate Cycle Runas": os DESENHOS do autor, cada um no
código Unicode da runa (a tabela das runas: src/scripts/comentarios/presencas.ts, a planilha "Runas" do autor):

  U+E000 (uso privado) = a Quinta Runa d'A Morte: o símbolo alquímico do sangue (triângulo de ponta para baixo, com uma barra e um
                         traço dentro). Não existe no Unicode: mora na área de uso privado, que nenhum outro texto usa;
  𐤚 (U+1091A) = a Quinta Runa d'Os Amantes: duas linhas em pé cortadas pelo mesmo traço diagonal da ᚾ;
  ☼ (U+263C)  = a Primeira Runa d'O Sol: o ☼ feito só de linhas retas (um losango vazado e oito raios retos).
  🜾 (U+1F73E) = a Primeira Runa d'O Mago, 𐅲 (U+10172) = a Décima Runa d'O Julgamento, 𐅰 (U+10170) = a Décima Quinta Runa d'A Torre,
  𐅦 (U+10166) = a Décima Sétima Runa d'A Estrela e 𐅉 (U+10149) = a Décima Sétima Runa d'O Sol: os desenhos do zip de 02/12/2026;
  ᚦ (U+16A6) = a Primeira Runa d'O Imperador (mandada à parte no mesmo dia);
  e 19 runas DESENHADAS EM GEOMETRIA a partir das descrições do autor (o símbolo do Unicode com os círculos trocados por losangos):
  tools/desenhos_das_runas.py, lista GEOMETRIAS (⸸ ♂ 𐩼 ☉ 🜶 ☮ ♅ ♁ Ꮻ Ꭽ Ꮦ Ю Ω 🜤 ⍾ ⚷ ⍕ ♡ ۞).

Até 01/12 as duas primeiras moravam nas letras "a" e "b"; saíram de lá para a fonte poder ir na FRENTE de qualquer texto (o corpo dos
comentários, o selo ao lado do nome) sem trocar letra nenhuma: ela só tem estes códigos (unicode-range), então todo lugar que usa a
família "Hate Cycle Runas" desenha essas runas com o desenho do autor, e todo o resto com as fontes de sempre.

Os desenhos são os PNGs do autor (guardados/runas-proprias/), medidos pixel a pixel e passados para polígonos (abaixo, em coordenadas
da imagem: x para a direita, y para baixo). Linhas retas apenas: o glifo é exatamente o desenho.

Saída: src/assets/fontes/runas-proprias/hate-cycle-runas.ttf (a fonte inteira, pequena). Quem a recorta e a serve ao site é o
tools/gerar_fontes_das_runas.py (família "Hate Cycle Runas", a PRIMEIRA da lista: o unicode-range dela tem só os códigos acima). Rode este script de novo só se um desenho mudar ou entrar uma runa própria nova; depois, o outro.
Precisa de: pip install fonttools skia-pathops shapely opencv-python-headless pillow
"""
import os
import sys

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import desenhos_das_runas  # noqa: E402  (02/12/2026: as runas desenhadas em geometria, losangos no lugar dos círculos)
import normalizar_runas  # noqa: E402

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(RAIZ, "src", "assets", "fontes", "runas-proprias", "hate-cycle-runas.ttf")
UPM = 1000
ALTURA = 700        # a altura do desenho, em unidades (a altura das maiúsculas da Noto Sans é ~714)
MARGEM = 50         # espaço dos dois lados

# ── os desenhos (coordenadas da imagem do autor) ──

# "Primeira Runa d'O Sol.png" (444 × 444, 01/12/2026): medido com o OpenCV (o menor retângulo de cada pedaço; a borda ajustada para a
# área dos polígonos bater com a da imagem, 33.698 × 33.709 px²). Oito raios (os de pé e deitados com 25,6 px de espessura; os
# diagonais, 26) em volta de um losango de borda ~27,5 px. O desenho do autor não é perfeitamente simétrico (o raio de cima está 2 px à
# direita do de baixo): o glifo segue o desenho.
SOL = {
    "fundo": 442.8, "esquerda": 1.2, "altura": 441.6,
    "formas": [
        [(235.8, 93.8), (210.2, 93.8), (210.2, 1.2), (235.8, 1.2)],          # o raio de cima, e daí no sentido do relógio
        [(322.5, 140.9), (304.1, 122.5), (369.5, 57.1), (387.9, 75.5)],
        [(442.8, 235.8), (350.2, 235.8), (350.2, 210.2), (442.8, 210.2)],
        [(368.5, 387.9), (303.1, 322.5), (321.5, 304.1), (386.9, 369.5)],
        [(233.8, 442.8), (208.2, 442.8), (208.2, 350.2), (233.8, 350.2)],
        [(74.5, 386.9), (56.1, 368.5), (121.5, 303.1), (139.9, 321.5)],
        [(93.8, 233.8), (1.2, 233.8), (1.2, 208.2), (93.8, 208.2)],
        [(122.5, 139.9), (57.1, 74.5), (75.5, 56.1), (140.9, 121.5)],
        [(221.0, 335.4), (107.6, 222.0), (221.0, 108.6), (334.4, 222.0)],     # o losango cheio
    ],
    "buracos": [
        [(221.0, 296.6), (146.4, 222.0), (221.0, 147.4), (295.6, 222.0)],     # o vão do losango
    ],
    "por_cima": [],
}

# "Quinta Runa d'A Morte.png" (1200 × 1014): triângulo de borda 75 px; a barra divide o vão em dois buracos; o traço fica no de cima.
SANGUE = {
    "fundo": 982, "esquerda": 30, "altura": 930,
    "formas": [
        [(30, 52), (1172, 52), (601, 982)],                                   # o triângulo cheio
    ],
    "buracos": [
        [(139.4, 108), (1062.6, 108), (831.1, 485), (370.9, 485)],            # o vão de cima (acima da barra)
        [(405.2, 541), (796.8, 541), (601, 859.8)],                           # o vão de baixo (abaixo da barra)
    ],
    "por_cima": [
        [(409, 268), (794, 268), (794, 325), (409, 325)],                     # o traço dentro do vão de cima
    ],
}
# "Quinta Runa d'Os Amantes.png" (386 × 564; versão corrigida pelo autor em 03/11, o traço subindo para a direita, como o da ᚾ): duas
# linhas em pé (62 px) e o traço diagonal (~30°), por cima das duas.
AMANTES = {
    "fundo": 564, "esquerda": 0, "altura": 564,
    "formas": [
        [(101, 0), (163, 0), (163, 564), (101, 564)],
        [(223, 0), (285, 0), (285, 564), (223, 564)],
        [(0, 359), (354, 153), (386, 206), (31, 411)],
    ],
    "buracos": [],
    "por_cima": [],
}

# ── 02/12/2026: o zip do autor com cinco desenhos ("Primeira Runa d'O Mago.png"…), cada um no código da casa da planilha ──
# Medidos com o OpenCV (contornos do alfa ampliado 8×, simplificados; coordenadas quase iguais alinhadas, para as linhas em pé e
# deitadas ficarem retas de verdade); a área e o desenho conferidos contra a imagem (IoU ≥ 0,97, a diferença é a borda suavizada).

# "Primeira Runa d'O Mago.png" (2790 × 3075): o tridente com o losango vazado na ponta e os dois braços dobrados.
MAGO = {
    "fundo": 3072.8, "esquerda": 0.0, "altura": 3072.8,
    "formas": [
        [(1395, 0), (973.3, 410.8), (1328.3, 774.4), (1328.3, 1734.9), (500.6, 1734.9), (918.4, 1106.9), (470.4, 702.6), (0, 1026.6), (77.2, 1133), (458.9, 873.9), (741.4, 1133), (249.2, 1870.1), (1328.3, 1870.1), (1328.3, 3072.8), (1461.7, 3072.8), (1461.7, 1870.1), (2540.8, 1870.1), (2048.6, 1133), (2331.1, 873.9), (2712.4, 1133), (2790, 1026.6), (2319.6, 702.6), (1871.6, 1106.9), (2289.4, 1734.9), (1461.7, 1734.9), (1461.7, 774.4), (1816.7, 410.8)],
    ],
    "buracos": [
        [(1395, 190.7), (1625.8, 410.8), (1395, 648.9), (1164.2, 410.8)],
    ],
    "por_cima": [],
}

# "Décima Runa d'O Julgamento.png" (179 × 104).
JULGAMENTO = {
    "fundo": 104.0, "esquerda": 0.0, "altura": 102.9,
    "formas": [
        [(0, 1.1), (0, 104), (14.2, 104), (14.2, 13.2), (57.1, 13.2), (57.1, 104), (71, 104), (71, 55.9), (121, 55.9), (121, 104), (179, 104), (179, 91.8), (135, 91.8), (135, 55.9), (176.8, 55.9), (176.8, 44), (135, 44), (135, 13.2), (179, 13.2), (179, 1.1), (121, 1.1), (121, 44), (71, 44), (71, 1.1)],
    ],
    "buracos": [
    ],
    "por_cima": [],
}

# "Décima Quinta Runa d'A Torre.png" (153 × 144): dois quadrados vazados lado a lado sobre três pernas.
TORRE = {
    "fundo": 144.0, "esquerda": 0.0, "altura": 144.0,
    "formas": [
        [(0, 0), (0, 144), (19.2, 144), (19.2, 85), (66.9, 85), (66.9, 144), (86.1, 144), (86.1, 85), (133.8, 85), (133.8, 144), (153, 144), (153, 0)],
    ],
    "buracos": [
        [(86.1, 17.1), (133.8, 17.1), (133.8, 67.9), (86.1, 67.9)],
        [(19.2, 17.1), (66.9, 17.1), (66.9, 67.9), (19.2, 67.9)],
    ],
    "por_cima": [],
}

# "Décima Sétima Runa d'A Estrela.png" (109 × 144).
ESTRELA = {
    "fundo": 144.0, "esquerda": 0.0, "altura": 143.0,
    "formas": [
        [(0, 1), (0, 144), (18.1, 144), (18.1, 16.5), (46.8, 16.5), (46.8, 81.7), (61.9, 81.7), (61.9, 16.5), (90.3, 16.5), (90.3, 56.1), (109, 56.1), (109, 1)],
    ],
    "buracos": [
    ],
    "por_cima": [],
}

# "Décima Sétima Runa d'O Sol.png" (125 × 195): o triângulo vazado sobre um cabo.
SOL_17 = {
    "fundo": 193.8, "esquerda": 1.2, "altura": 193.8,
    "formas": [
        [(69.3, 0), (56.3, 0), (54.4, 1.4), (1.2, 143.5), (54.4, 143.5), (54.4, 193.8), (71.3, 193.8), (71.3, 143.5), (125, 143.5)],
    ],
    "buracos": [
        [(62.6, 27.8), (101.1, 127.5), (24.3, 127.5)],
    ],
    "por_cima": [],
}
# "Primeira Runa d'O Imperador.png" (1109 × 2629, mandada à parte no mesmo dia): a ᚦ do autor, a haste levemente inclinada como no
# desenho (6 px em 2629) e o triângulo vazado.
IMPERADOR = {
    "fundo": 2629.0, "esquerda": 0.0, "altura": 2628.4,
    "formas": [
        [(6.1, 0.6), (0, 2629), (176.9, 2629), (179.2, 1952.3), (1109, 1260.4), (182.2, 530.6), (182.2, 0.6)],
    ],
    "buracos": [
        [(182.2, 755.9), (817.1, 1256.8), (179.2, 1731.1)],
    ],
    "por_cima": [],
}

# "Décima Runa d'A Roda da Fortuna.png" (230 × 227, desenho do autor de 02/12, fundo branco: o alfa é o escuro da imagem): a barra de
# cima, as quatro linhas com três ângulos e as duas perninhas. Medida como as do zip (IoU 0,99).
RODA_10 = {
    "fundo": 227.0, "esquerda": 0.0, "altura": 227.0,
    "formas": [
        [(1.2, 0), (1.2, 28.2), (43.4, 28.2), (58.9, 81.6), (0, 159.8), (78.8, 227), (96.4, 206.8), (96.4, 205.7), (37.9, 155.7), (77.3, 103.6), (114.9, 134.2), (116.4, 134.2), (152.7, 103.6), (192, 154.7), (192, 155.7), (133.6, 205.7), (133.6, 206.8), (150.9, 227), (230, 159.8), (171.1, 81.6), (186.6, 28.2), (228.8, 28.2), (228.8, 0)],
    ],
    "buracos": [
        [(73.1, 31.6), (73.1, 30.6), (156.9, 30.6), (156.9, 31.6), (144.9, 73.7), (114.9, 98.8), (85.1, 73.7)],
    ],
    "por_cima": [],
}

# "Terceira Runa d'A Justiça.png" (134 × 204, desenho do autor de 02/12, fundo branco): o "J" com o fundo em ângulo. É letra do
# teclado, então mora no U+E002 (uso privado), não no "J": a letra digitada num comentário continua letra.
JUSTICA_3 = {
    "fundo": 204.0, "esquerda": 0.0, "altura": 204.0,
    "formas": [
        [(134, 0), (114.1, 0), (114.1, 132.1), (64.6, 176.7), (13.4, 128.6), (0, 142.1), (63.2, 204), (134, 141.1)],
    ],
    "buracos": [
    ],
    "por_cima": [],
}

# "Décima Terceira Runa d'A Temperança.png" (156 × 217, desenho do autor de 02/12, fundo branco): o "ʒ" de traço reto.
TEMPERANCA_13 = {
    "fundo": 217.0, "esquerda": 0.7, "altura": 217.0,
    "formas": [
        [(154.9, 0), (21.3, 0), (21.3, 21.9), (110.1, 21.9), (54.2, 93.6), (118.3, 147.6), (118.3, 149.5), (70, 188.9), (14.2, 146), (13.2, 146), (0.7, 162.3), (70, 217), (152.4, 149.5), (150.8, 147.6), (84.2, 90.2)],
    ],
    "buracos": [
    ],
    "por_cima": [],
}


# (nome do glifo, código Unicode, desenho). O código é o da casa da planilha (presencas.ts); só desenho = área de uso privado (U+E000…).
GLIFOS = [
    ("uniE000", 0xE000, SANGUE),     # Quinta Runa d'A Morte
    ("u1091A", 0x1091A, AMANTES),    # 𐤚 Quinta Runa d'Os Amantes
    ("uni263C", 0x263C, SOL),        # ☼ Primeira Runa d'O Sol
    ("u1F73E", 0x1F73E, MAGO),       # 🜾 Primeira Runa d'O Mago
    ("u10172", 0x10172, JULGAMENTO), # 𐅲 Décima Runa d'O Julgamento
    ("u10170", 0x10170, TORRE),      # 𐅰 Décima Quinta Runa d'A Torre
    ("u10166", 0x10166, ESTRELA),    # 𐅦 Décima Sétima Runa d'A Estrela
    ("u10149", 0x10149, SOL_17),     # 𐅉 Décima Sétima Runa d'O Sol
    ("uni16A6", 0x16A6, IMPERADOR),  # ᚦ Primeira Runa d'O Imperador
    ("uni0A32", 0x0A32, RODA_10),    # ਲ Décima Runa d'A Roda da Fortuna (desenho do autor; entra no site na publicação conjunta)
    ("uniE002", 0xE002, JUSTICA_3),  # J Terceira Runa d'A Justiça (desenho do autor; idem)
    ("uni0292", 0x0292, TEMPERANCA_13),  # ʒ Décima Terceira Runa d'A Temperança (desenho do autor; idem)
]


def caminho(poligonos, conv) -> pathops.Path:
    p = pathops.Path()
    pen = p.getPen()
    for poli in poligonos:
        pts = [conv(x, y) for x, y in poli]
        pen.moveTo(pts[0])
        for pt in pts[1:]:
            pen.lineTo(pt)
        pen.closePath()
    return p


def glifo(desenho):
    s = ALTURA / desenho["altura"]
    conv = lambda x, y: (round(MARGEM + (x - desenho["esquerda"]) * s, 1), round((desenho["fundo"] - y) * s, 1))
    cheio = caminho(desenho["formas"], conv)
    cheio.simplify()  # junta as formas que se cruzam (as duas linhas e o traço) num contorno só
    if desenho["buracos"]:
        cheio = pathops.op(cheio, caminho(desenho["buracos"], conv), pathops.PathOp.DIFFERENCE)
    if desenho["por_cima"]:
        cheio = pathops.op(cheio, caminho(desenho["por_cima"], conv), pathops.PathOp.UNION)
    pen = TTGlyphPen(None)
    cheio.draw(pen)
    g = pen.glyph()
    xs = [x for x, _ in conv_pts(desenho, conv)]
    largura = round(max(xs) + MARGEM)
    return g, largura


def conv_pts(desenho, conv):
    return [conv(x, y) for poli in desenho["formas"] + desenho["por_cima"] for x, y in poli]


def main() -> None:
    glifos, larguras = {".notdef": TTGlyphPen(None).glyph(), "space": TTGlyphPen(None).glyph()}, {".notdef": (500, 0), "space": (300, 0)}
    for nome, _codigo, desenho in GLIFOS:
        g, larg = glifo(desenho)
        glifos[nome] = g
        larguras[nome] = (larg, MARGEM)
    # 02/12/2026: as desenhadas em geometria (tools/desenhos_das_runas.py), encaixadas na caixa padrão
    for nome, _codigo, forma, _runa in desenhos_das_runas.GEOMETRIAS:
        g, larg = normalizar_runas.glifo_de(normalizar_runas.caber(forma))
        glifos[nome] = g
        larguras[nome] = (larg, MARGEM)
    todos = [(nome, codigo) for nome, codigo, _ in GLIFOS] + [(nome, codigo) for nome, codigo, _, _ in desenhos_das_runas.GEOMETRIAS]
    assert len({c for _, c in todos}) == len(todos), "código repetido entre GLIFOS e GEOMETRIAS"
    fb = FontBuilder(UPM, isTTF=True)
    ordem = [".notdef", "space", *(nome for nome, _ in todos)]
    fb.setupGlyphOrder(ordem)
    fb.setupCharacterMap({0x20: "space", **{codigo: nome for nome, codigo in todos}})
    fb.setupGlyf(glifos)
    fb.setupHorizontalMetrics(larguras)
    fb.setupHorizontalHeader(ascent=900, descent=-200)
    fb.setupNameTable({"familyName": "Hate Cycle Runas", "styleName": "Regular", "uniqueFontIdentifier": "HateCycleRunas-Regular-20261202b",
                       "fullName": "Hate Cycle Runas", "psName": "HateCycleRunas-Regular", "version": "Version 1.003",
                       "copyright": "Desenhos de Lusca Sharktopus (Hate Cycle)"})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-200, usWinAscent=900, usWinDescent=200, sxHeight=500, sCapHeight=ALTURA)
    fb.setupPost()
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    fb.save(SAIDA)
    codigos = ", ".join(f"U+{codigo:04X}" for _, codigo in todos)
    print(f"✔ {os.path.relpath(SAIDA, RAIZ)} ({os.path.getsize(SAIDA)} bytes): {len(todos)} runas ({codigos})")


if __name__ == "__main__":
    main()
