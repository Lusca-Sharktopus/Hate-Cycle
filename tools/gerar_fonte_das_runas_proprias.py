#!/usr/bin/env python3
"""A fonte das runas PRÓPRIAS de Hᴀᴛᴇ Cʏᴄʟᴇ (03/11/2026, pedido do autor), "Hate Cycle Runas": os DESENHOS do autor, cada um no
código Unicode da runa (a tabela das runas: src/scripts/comentarios/presencas.ts, a planilha "Runas" do autor):

  U+E000 (uso privado) = a Quinta Runa d'A Morte: o símbolo alquímico do sangue (triângulo de ponta para baixo, com uma barra e um
                         traço dentro). Não existe no Unicode: mora na área de uso privado, que nenhum outro texto usa;
  𐤚 (U+1091A) = a Quinta Runa d'Os Amantes: duas linhas em pé cortadas pelo mesmo traço diagonal da ᚾ;
  ☼ (U+263C)  = a Primeira Runa d'O Sol: o ☼ feito só de linhas retas (um losango vazado e oito raios retos).

Até 01/12 as duas primeiras moravam nas letras "a" e "b"; saíram de lá para a fonte poder ir na FRENTE de qualquer texto (o corpo dos
comentários, o selo ao lado do nome) sem trocar letra nenhuma: ela só tem estes três códigos (unicode-range), então todo lugar que usa a
família "Hate Cycle Runas" desenha essas runas com o desenho do autor, e todo o resto com as fontes de sempre.

Os desenhos são os PNGs do autor (guardados/runas-proprias/), medidos pixel a pixel e passados para polígonos (abaixo, em coordenadas
da imagem: x para a direita, y para baixo). Linhas retas apenas: o glifo é exatamente o desenho.

Saída: src/assets/fontes/runas-proprias/hate-cycle-runas.ttf (a fonte inteira, pequena). Quem a recorta e a serve ao site é o
tools/gerar_fontes_das_runas.py (família "Hate Cycle Runas", a PRIMEIRA da lista: o unicode-range dela tem só os códigos acima). Rode este script de novo só se um desenho mudar ou entrar uma runa própria nova; depois, o outro.
Precisa de: pip install fonttools skia-pathops
"""
import os

import pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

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
    for nome, desenho in (("uniE000", SANGUE), ("u1091A", AMANTES), ("uni263C", SOL)):
        g, larg = glifo(desenho)
        glifos[nome] = g
        larguras[nome] = (larg, MARGEM)
    fb = FontBuilder(UPM, isTTF=True)
    ordem = [".notdef", "space", "uniE000", "u1091A", "uni263C"]
    fb.setupGlyphOrder(ordem)
    fb.setupCharacterMap({0x20: "space", 0xE000: "uniE000", 0x1091A: "u1091A", 0x263C: "uni263C"})
    fb.setupGlyf(glifos)
    fb.setupHorizontalMetrics(larguras)
    fb.setupHorizontalHeader(ascent=900, descent=-200)
    fb.setupNameTable({"familyName": "Hate Cycle Runas", "styleName": "Regular", "uniqueFontIdentifier": "HateCycleRunas-Regular-20261201",
                       "fullName": "Hate Cycle Runas", "psName": "HateCycleRunas-Regular", "version": "Version 1.001",
                       "copyright": "Desenhos de Lusca Sharktopus (Hate Cycle)"})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-200, usWinAscent=900, usWinDescent=200, sxHeight=500, sCapHeight=ALTURA)
    fb.setupPost()
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    fb.save(SAIDA)
    print(f"✔ {os.path.relpath(SAIDA, RAIZ)} ({os.path.getsize(SAIDA)} bytes): U+E000 = A Morte 5, 𐤚 = Os Amantes 5, ☼ = O Sol 1")


if __name__ == "__main__":
    main()
