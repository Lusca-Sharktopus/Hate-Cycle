"""As runas todas do MESMO tamanho, no MESMO lugar e com a MESMA grossura de traço (02/12/2026, pedido do autor).

Usado por tools/gerar_fontes_das_runas.py, DEPOIS de recortar cada fonte (Noto e a "Hate Cycle Runas"): cada glifo de runa é redesenhado
aqui, nos próprios recortes que vão para o site. As fontes originais não mudam.

1. Tamanho e lugar: cada runa é escalada (sem deformar) para caber numa caixa de ALTURA × LARGURA_MAXIMA unidades (a altura das
   maiúsculas, 700 de 1000), centrada na altura dessa caixa (de 0 a 700, em cima da linha de base) e com MARGEM dos dois lados. Antes,
   cada fonte punha a runa onde queria: a ᛃ pequena no meio da altura, o 𝆦 deslocado, o ⌤ e a ꑭ miúdos.
2. Grossura: depois do tamanho, mede-se a grossura de traço de cada runa (ver grossura()). A grossura de todas passa a ser
   GROSSURA_DO_TRACO (62 de 1000, a escolhida pelo autor; a média de todas as runas daria ~76,5): o contorno
   de cada uma é deslocado para fora (engrossa) ou para dentro (afina) pela metade da diferença (shapely buffer, cantos em ponta).
   Tamanho e grossura juntos: o deslocamento é procurado de modo que, DEPOIS de caber de novo na caixa (engrossar aumenta a caixa, e
   caber de novo afina um pouco), a grossura dê a média.
   Engrossar nunca fecha um vão nem junta dois pedaços: os vãos (o losango do ☼ e do 🜾, o miolo do ⛧) encolhem no máximo metade do
   raio deles (o traço em volta engrossa mais para fora), e pedaços soltos continuam à mesma distância (os raios do ☼ recuam um pouco
   do lado do losango). Uma fenda que fecharia (as do 平, 虫) limita o quanto a runa engrossa.

Curvas viram polígonos de lados bem curtos (no máximo TOLERANCIA unidades fora da curva verdadeira: invisível no tamanho em que as
runas aparecem). Precisa de: pip install fonttools skia-pathops shapely
"""
import math
from functools import reduce

import pathops
from fontTools.pens.basePen import BasePen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.geometry import MultiPolygon, Polygon
from shapely.geometry.polygon import orient

# A grossura do traço de TODAS as runas, em unidades de 1000 (02/12/2026: o autor viu 50, 63, 76,5 = a média de todas, 90 e 105, e
# escolheu 62). None = a média das grossuras de todas as runas.
GROSSURA_DO_TRACO = 62
ALTURA = 700          # a altura da caixa (as maiúsculas da Noto Sans têm ~714)
# Runas que o autor quis MAIS BAIXAS que as outras (continuam centradas na altura da caixa): código → altura
# (nenhuma hoje: a ₪ chegou a ser testada com 60%, 75% e 80% da altura, e o autor ficou com a altura normal)
ALTURAS_MENORES: dict[int, float] = {}
LARGURA_MAXIMA = 950  # runa muito larga (𐅲) cabe pela largura
MARGEM = 50           # espaço dos dois lados
TOLERANCIA = 1.0      # unidades (de 1000) entre a curva e os lados que a substituem
ESCALA_DA_MEDIDA = 1.0  # pixels por unidade, na medida da grossura
FOLGA = 12            # unidades: dois pedaços (ou as bordas de uma fenda) continuam pelo menos ~2×FOLGA longe um do outro


class _Achatar(BasePen):
    """Contornos de um glifo como listas de pontos (curvas viram segmentos curtos)."""

    def __init__(self, glyphSet=None):
        super().__init__(glyphSet)
        self.aneis: list[list[tuple[float, float]]] = []
        self._atual: list[tuple[float, float]] = []

    def _moveTo(self, p):
        self._atual = [p]

    def _lineTo(self, p):
        self._atual.append(p)

    def _passos(self, pontos) -> int:
        comprimento = sum(math.dist(a, b) for a, b in zip(pontos, pontos[1:]))
        return max(2, min(64, int(math.ceil(math.sqrt(comprimento / (8 * TOLERANCIA)) * 2))))

    def _qCurveToOne(self, p1, p2):
        p0 = self._atual[-1]
        n = self._passos([p0, p1, p2])
        for i in range(1, n + 1):
            t = i / n
            a, b, c = (1 - t) ** 2, 2 * (1 - t) * t, t * t
            self._atual.append((a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]))

    def _curveToOne(self, p1, p2, p3):
        p0 = self._atual[-1]
        n = self._passos([p0, p1, p2, p3])
        for i in range(1, n + 1):
            t = i / n
            a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3
            self._atual.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))

    def _closePath(self):
        if len(self._atual) >= 3:
            self.aneis.append(self._atual)
        self._atual = []

    _endPath = _closePath


def forma_do_glifo(glyphset, nome: str):
    """O desenho de um glifo como uma área do shapely (componentes desmontados, sobreposições resolvidas)."""
    caminho = pathops.Path()
    glyphset[nome].draw(caminho.getPen(glyphSet=glyphset))
    caminho.simplify(fix_winding=True)  # sobreposições e sentidos dos contornos resolvidos: dentro = ímpar
    pen = _Achatar()
    caminho.draw(pen)
    partes = [Polygon(a).buffer(0) for a in pen.aneis]
    if not partes:
        return None
    return reduce(lambda x, y: x.symmetric_difference(y), partes)


def grossura(forma) -> float:
    """Grossura do traço. O desenho é rasterizado (ESCALA_DA_MEDIDA pixels por unidade) e a transformada de distância diz, para cada
    pixel de dentro, a que distância ele está da borda. Num traço reto de grossura g, essa distância vai de 0 (borda) a g/2 (meio) e a
    média é g/4: a grossura é 4 × a média das distâncias. Cada traço pesa pelo tamanho dele, e vale também para traços curtos (os raios
    do ☼), em que a conta de área ÷ perímetro erraria."""
    import cv2
    import numpy as np
    from PIL import Image, ImageDraw

    if forma.is_empty:
        return 0.0
    k = ESCALA_DA_MEDIDA
    x0, y0, x1, y1 = forma.bounds
    w, h = int((x1 - x0) * k) + 6, int((y1 - y0) * k) + 6
    im = Image.new("L", (w, h), 0)
    dr = ImageDraw.Draw(im)
    conv = lambda c: [((x - x0) * k + 3, (y1 - y) * k + 3) for x, y in c]
    for p in pedacos(forma):
        dr.polygon(conv(p.exterior.coords), fill=255)
        for anel in p.interiors:
            dr.polygon(conv(anel.coords), fill=0)
    a = np.array(im)
    dentro = a > 127
    if not dentro.any():
        return 0.0
    dt = cv2.distanceTransform(dentro.astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE)
    return float(4 * dt[dentro].mean() / k)


def caber(forma, altura: float = ALTURA):
    """Escala (sem deformar) e move a runa para a caixa: altura `altura` (ALTURA; menor só para as de ALTURAS_MENORES) ou largura
    LARGURA_MAXIMA, centrada em 0…ALTURA, com MARGEM."""
    x0, y0, x1, y1 = forma.bounds
    w, h = x1 - x0, y1 - y0
    s = min(altura / h if h else 1e9, LARGURA_MAXIMA / w if w else 1e9)
    from shapely import affinity

    f = affinity.affine_transform(forma, [s, 0, 0, s, MARGEM - x0 * s, (ALTURA - h * s) / 2 - y0 * s])
    return f


def topologia(forma) -> tuple[int, int]:
    """(quantos pedaços, quantos vãos): o que não pode mudar ao engrossar (o losango vazado do ☼ não pode virar losango cheio)."""
    poligonos = list(forma.geoms) if isinstance(forma, MultiPolygon) else [forma]
    poligonos = [p for p in poligonos if not p.is_empty and p.area > 1]
    return len(poligonos), sum(sum(1 for i in p.interiors if Polygon(i).area > 1) for p in poligonos)


def raio_de_dentro(anel) -> float:
    """O raio do maior círculo que cabe num vão (o quanto ele pode encolher)."""
    from shapely.ops import polylabel

    vao = Polygon(anel)
    return vao.exterior.distance(polylabel(vao, tolerance=1.0))


def desloca(g, x: float):
    """O contorno deslocado `x` unidades para fora (para dentro com x < 0), cantos em ponta."""
    return g.buffer(x, join_style="mitre", mitre_limit=2.5)


def pedacos(forma) -> list:
    return [p for p in (list(forma.geoms) if isinstance(forma, MultiPolygon) else [forma]) if not p.is_empty and p.area > 1]


def maior_deslocamento(f, d: float) -> float:
    """O maior deslocamento até `d` que não fecha uma fenda de um pedaço em vão novo (com uma FOLGA de sobra)."""
    def ok(x):
        for p in pedacos(f):
            tp = topologia(desloca(p, x + FOLGA))
            if tp[0] != 1 or tp[1] > topologia(p)[1]:
                return False
        return True

    if ok(d):
        return d
    baixo, alto = 0.0, d
    for _ in range(12):
        meio = (baixo + alto) / 2
        if ok(meio):
            baixo = meio
        else:
            alto = meio
    return baixo


def com_vaos(p, d: float):
    """Um pedaço deslocado `d` para fora, mas com os vãos que ele já tinha (o losango do ☼ e do 🜾, o miolo do ⛧) encolhendo no máximo
    METADE do raio deles: o traço em volta engrossa para fora, e o vão continua aberto e visível."""
    g = desloca(p, d)
    for anel in p.interiors:
        if Polygon(anel).area > 1:
            g = g.difference(desloca(Polygon(anel), -min(d, raio_de_dentro(anel) / 2)))
    return g


def construir(f, d: float, vaos: bool):
    """A runa com o traço deslocado `d`. Engrossando, cada pedaço engrossa sozinho e os pedaços continuam SEPARADOS pela mesma
    distância de antes (o pedaço menor recua: os raios do ☼ ficam um pouco mais curtos do lado do losango, em vez de grudar nele);
    com `vaos`, os vãos de cada pedaço também ficam abertos (com_vaos)."""
    if d <= 0:
        return desloca(f, d)
    ps = sorted(pedacos(f), key=lambda p: -p.area)
    grossos = [com_vaos(p, d) if vaos else desloca(p, d) for p in ps]
    saida = []
    for i, (p, g) in enumerate(zip(ps, grossos)):
        if saida:
            outros = [q for j, q in enumerate(ps) if j != i]
            distancia = min(p.distance(q) for q in outros)
            # A distância é euclidiana (cantos redondos): com cantos em ponta, a quina de um pedaço deslocado de muito avançava sobre
            # o vizinho e o mordia (os pontos do 心, 02/12).
            g2 = g.difference(reduce(lambda a, b: a.union(b), saida).buffer(max(distancia, 2 * FOLGA)))
            if g2.area > 0.3 * g.area:
                g = g2
        saida.append(g)
    return reduce(lambda a, b: a.union(b), saida)


def ajustar(forma, alvo: float, altura: float = ALTURA):
    """Tamanho e grossura juntos: procura (por bisseção) o deslocamento que, depois de caber de novo na caixa, dá a grossura `alvo`
    (medida sem a folga dos vãos, que é só onde há vão); depois constrói a runa com esse deslocamento, guardando os vãos."""
    f = caber(forma, altura)
    w0 = grossura(f)
    if abs(w0 - alvo) < 0.5:
        return f
    if w0 > alvo:
        baixo, alto = -0.48 * w0, 0.0
    else:
        baixo, alto = 0.0, maior_deslocamento(f, alvo - w0)
    medir = lambda x: grossura(caber(construir(f, x, vaos=False), altura))
    if w0 < alvo and medir(alto) <= alvo:
        d = alto
    else:
        for _ in range(16):
            meio = (baixo + alto) / 2
            if medir(meio) < alvo:
                baixo = meio
            else:
                alto = meio
        d = (baixo + alto) / 2
    return caber(construir(f, d, vaos=True), altura)


def glifo_de(forma):
    """A área de volta para um glifo TrueType (contorno de fora no sentido do relógio, buracos ao contrário) e a largura de avanço."""
    forma = forma.simplify(TOLERANCIA / 2, preserve_topology=True)
    poligonos = list(forma.geoms) if isinstance(forma, MultiPolygon) else [forma]
    pen = TTGlyphPen(None)
    for p in poligonos:
        if p.is_empty:
            continue
        p = orient(p, sign=-1.0)
        for anel in [p.exterior, *p.interiors]:
            pts = []
            for x, y in list(anel.coords)[:-1]:
                q = (round(x), round(y))
                if not pts or pts[-1] != q:
                    pts.append(q)
            if len(pts) > 1 and pts[0] == pts[-1]:
                pts.pop()
            if len(pts) < 3:
                continue
            pen.moveTo(pts[0])
            for q in pts[1:]:
                pen.lineTo(q)
            pen.closePath()
    avanco = round(forma.bounds[2] + MARGEM)
    return pen.glyph(), avanco


def medir(fonte, cps) -> dict[int, float]:
    """A grossura de cada runa de uma fonte (já recortada) depois de caber na caixa."""
    gs = fonte.getGlyphSet()
    cmap = fonte.getBestCmap()
    saida = {}
    for cp in cps:
        f = forma_do_glifo(gs, cmap[cp])
        if f is not None and not f.is_empty:
            saida[cp] = grossura(caber(f, ALTURAS_MENORES.get(cp, ALTURA)))
    return saida


def redesenhar(fonte, cps, alvo: float) -> None:
    """Troca, na fonte recortada, o desenho de cada runa pelo normalizado (tamanho, lugar e grossura `alvo`)."""
    gs = fonte.getGlyphSet()
    cmap = fonte.getBestCmap()
    novos, alturas = {}, {}
    for cp in cps:
        nome = cmap[cp]
        f = forma_do_glifo(gs, nome)
        if f is None or f.is_empty:
            continue
        alturas[nome] = ALTURAS_MENORES.get(cp, ALTURA)
        novos[nome] = glifo_de(ajustar(f, alvo, alturas[nome]))
    glyf = fonte["glyf"]
    for nome, (g, avanco) in novos.items():
        glyf[nome] = g
        g.recalcBounds(glyf)
        fonte["hmtx"][nome] = (avanco, g.xMin if hasattr(g, "xMin") else 0)
        # confere: dentro da caixa, centrada na altura, com a margem dos dois lados
        alto, largo = g.yMax - g.yMin, g.xMax - g.xMin
        assert g.yMin >= -1 and g.yMax <= ALTURA + 1 and abs((g.yMin + g.yMax) - ALTURA) <= 2, (nome, g.yMin, g.yMax)
        assert alto >= alturas[nome] - 2 or largo >= LARGURA_MAXIMA - 2, (nome, alto, largo)
        assert abs(g.xMin - MARGEM) <= 1 and abs(avanco - g.xMax - MARGEM) <= 1, (nome, g.xMin, g.xMax, avanco)
