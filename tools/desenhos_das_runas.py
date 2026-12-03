"""Runas próprias DESENHADAS EM GEOMETRIA (02/12/2026, descrições do autor, aprovadas por ele numa prancha de revisão).

A regra do autor: o símbolo do Unicode com os CÍRCULOS trocados por LOSANGOS (como a Segunda Runa d'A Imperatriz é o ♀ com o círculo em
linhas retas, ⚴, e a Primeira Runa d'O Mago, 🜾, tem o losango no lugar do círculo); pedaço de círculo vira pedaço de losango (a cúpula
do ⍾ vira telhado, o "Є" do 🜤 vira "<"). Linhas retas apenas.

Cada desenho é uma área do shapely em unidades de fonte (y para cima, ~700 de altura), feita de LINHAS (eixo + grossura T) e losangos.
O tamanho e a grossura finais não importam aqui: tools/gerar_fonte_das_runas_proprias.py encaixa cada um na caixa padrão, e
tools/gerar_fontes_das_runas.py (normalizar_runas.py) põe todas as runas do site na mesma grossura de traço.

Precisa de: pip install shapely
"""
import math

from shapely import affinity
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

T = 62  # traço do desenho (a grossura final vem de normalizar_runas.GROSSURA_DO_TRACO)
h = T / 2


def linha(*pts):
    """Uma linha (ou uma linha quebrada) com a grossura T e cantos em ponta."""
    return LineString(pts).buffer(h, cap_style="flat", join_style="mitre", mitre_limit=5)


def anel(*pts):
    """O contorno fechado de um polígono, com a grossura T."""
    return Polygon(pts).exterior.buffer(h, join_style="mitre", mitre_limit=5)


def losango(cx, cy, r, cheio=False):
    pts = [(cx, cy + r), (cx + r, cy), (cx, cy - r), (cx - r, cy)]
    return Polygon(pts) if cheio else anel(*pts)


def uniao(*g):
    return unary_union(list(g))


def cruz_virada():
    """⸸ Décima Runa d'O Diabo: a Primeira Runa d'A Suma Sacerdotisa (✝, o desenho da Noto Sans Symbols) de ponta-cabeça."""
    cruz = Polygon([(235, 0), (235, 400), (50, 400), (50, 499), (235, 499), (235, 700), (340, 700), (340, 499), (525, 499), (525, 400),
                    (340, 400), (340, 0)])
    return affinity.rotate(cruz, 180, origin=(287.5, 350))


def marte():
    """♂ Segunda Runa d'O Imperador: o losango, e a flecha saindo do meio da face de cima à direita, a 45° (como no ♂)."""
    cx, cy, r = 250, 250, 245
    mx, my = cx + r / 2, cy + r / 2
    ex, ey = mx + 300 / math.sqrt(2), my + 300 / math.sqrt(2)
    ponta = Polygon([(ex + 30, ey + 30), (ex - 140, ey + 30), (ex + 30, ey - 140)])
    return uniao(losango(cx, cy, r), linha((mx, my), (ex - 20, ey - 20)), ponta)


def sol_6():
    """🜶 Sexta Runa d'O Sol: o losango em cima, as pernas saindo do meio de cada face de baixo, com os pés."""
    return uniao(
        losango(300, 555, 130),
        linha((235, 490), (150, 31)), linha((365, 490), (450, 31)),
        linha((40, h), (220, h)), linha((380, h), (560, h)),
    )


def urano():
    """♅ Nona Runa d'O Eremita: o H com os ganchos para fora e o losango pequeno embaixo da haste."""
    return uniao(
        linha((30, 700 - h), (110, 700 - h), (110, 230 + h), (30, 230 + h)),
        linha((590, 700 - h), (510, 700 - h), (510, 230 + h), (590, 230 + h)),
        linha((110, 465), (510, 465)),
        linha((310, 700), (310, 200)),
        losango(310, 100, 100),
    )


def julgamento_19():
    """Ꭽ Décima Nona Runa d'O Julgamento: o "o" vira losango pequeno, ligado à haste com o T em cima; o traço em ν à direita."""
    return uniao(
        losango(150, 300, 120),
        linha((235, 385), (420, 520)),
        linha((440, 0), (440, 700)),
        linha((350, 700 - h), (530, 700 - h)),
        linha((440, 31), (640, 480), (760, 480)),
    )


def enforcado_4():
    """Ꮦ Quarta Runa d'O Enforcado: a barra de cima com o tique à esquerda e a haste descendo até o losango (o bojo)."""
    return uniao(
        linha((40, 700 - h), (520, 700 - h)),
        linha((40 + h, 700), (40 + h, 560)),
        linha((200, 700), (200, 230)),
        losango(400, 230, 200 + h),
    )


def omega():
    """Ω Primeira Runa d'A Roda da Fortuna: o losango aberto embaixo, as pernas retas curtas e os pés para fora."""
    cx, cy, r = 350, 360, 320
    return uniao(
        linha((cx - 120, 31), (cx - 120, cy - (r - 120)), (cx - r, cy), (cx, cy + r), (cx + r, cy), (cx + 120, cy - (r - 120)), (cx + 120, 31)),
        linha((cx - 280, h), (cx - 120 + h, h)), linha((cx + 120 - h, h), (cx + 280, h)),
    )


def roda_3():
    """🜤 Terceira Runa d'A Roda da Fortuna: o losango com a linha em pé só por dentro dele, a linha deitada e o "<" da mesma altura."""
    r = 260 - h
    e = h / math.sqrt(2)  # a ponta do "<" chega à mesma altura da quina do losango
    return uniao(
        losango(260, 350, r),
        linha((260, 350 - r), (260, 350 + r)),
        linha((520 - h, 350), (640 + r, 350)),
        linha((640 + r + e, 350 + r + e), (640, 350), (640 + r + e, 350 - r - e)),
    )


def sino():
    """⍾ Segunda Runa d'O Eremita: a cúpula vira telhado (meio losango), em cima do П com os pés para fora."""
    return uniao(
        anel((60, 330), (350, 620), (640, 330)),
        linha((190, 330), (190, h), (40, h)), linha((510, 330), (510, h), (660, h)),
    )


def quiron():
    """⚷ Primeira Runa d'A Carruagem: a haste com o "K" e um losango normal (não achatado) embaixo."""
    return uniao(linha((200, 700), (200, 270)), linha((420, 690), (210, 470), (420, 260)), losango(200, 135, 135))


def eremita_4():
    """⍕ Quarta Runa d'O Eremita: a Décima Runa d'A Torre (ᛄ, o desenho da Noto Sans Runic) com a barra de um T em cima."""
    ken = Polygon(
        [(50, 317), (50, 396), (196, 514), (196, 700), (284, 700), (284, 514), (429, 396), (429, 314), (284, 183), (284, 0), (194, 0), (194, 185)],
        [[(114, 357), (196, 282), (196, 423)], [(366, 357), (284, 423), (284, 282)]],
    )
    return uniao(ken, linha((40, 700 - h), (440, 700 - h)))


def coracao(a=240):
    """♡ Segunda Runa d'Os Amantes: o coração "quadriculado", 6 linhas retas; cheio, seria um losango com um losango menor tirado do topo."""
    return anel((350, 0), (0, 350), (350 - a / 2, 700 - a / 2), (350, 700 - a), (350 + a / 2, 700 - a / 2), (700, 350))


def estrela_de_8():
    """۞ Quarta Runa d'A Roda da Fortuna: um quadrado e um losango do mesmo tamanho, um sobre o outro, sem o círculo do meio."""
    lado, c = 470, 350
    r = lado / math.sqrt(2)
    return uniao(
        anel((c - lado / 2, c - lado / 2), (c + lado / 2, c - lado / 2), (c + lado / 2, c + lado / 2), (c - lado / 2, c + lado / 2)),
        anel((c, c + r), (c + r, c), (c, c - r), (c - r, c)),
    )


def olho_de_horus(a=165):
    """𐦝 Terceira Runa d'O Hierofante: do olho de Hórus fica SÓ o olho (sem sobrancelha, traço do canto e linhas de baixo), um losango
    achatado; a pupila vazada tem como lados de cima as próprias linhas da pálpebra, então dentro do olho só aparece o "V" de baixo
    dela, com a mesma inclinação (4 versões revisadas pelo autor, 02/12)."""
    k = 150 / 290
    return uniao(anel((40, 450), (330, 600), (620, 450), (330, 300)), linha((330 - a, 600 - k * a), (330, 600 - 2 * k * a), (330 + a, 600 - k * a)))


def shekel(d=115):
    """₪ Sexta Runa d'Os Amantes: o ₪ com os cantos em ponta e QUADRADO (altura = largura), as 4 linhas em pé a `d` uma da outra
    (a versão 3 de 6 que o autor comparou, 02/12): o "П" de fora, com a perna da direita descendo, e o "U" de dentro, com a perna da
    esquerda subindo."""
    a, b, c, e = h, h + d, h + 2 * d, h + 3 * d
    H = e + h
    return uniao(linha((a, 0), (a, H - h), (c, H - h), (c, h + d)), linha((b, H - h - d), (b, h), (e, h), (e, H)))


def cinco_quadrados(s=200):
    """𒇫 Sexta Runa d'A Roda da Fortuna: 5 quadrados encostados, uma grade 3×3 sem os quatro cantos (descrição do autor, 02/12): o
    contorno da cruz e o quadrado do meio."""
    o = h
    cruz = anel((o + s, o), (o + 2 * s, o), (o + 2 * s, o + s), (o + 3 * s, o + s), (o + 3 * s, o + 2 * s), (o + 2 * s, o + 2 * s),
                (o + 2 * s, o + 3 * s), (o + s, o + 3 * s), (o + s, o + 2 * s), (o, o + 2 * s), (o, o + s), (o + s, o + s))
    return uniao(cruz, anel((o + s, o + s), (o + 2 * s, o + s), (o + 2 * s, o + 2 * s), (o + s, o + 2 * s)))


CAIXA_L, CAIXA_A = 240, 260  # a caixa de baixo da Ⱋ e da Ⱍ (a mesma nas duas, pedido do autor)


def caixa_de_baixo(cx):
    return anel((cx - CAIXA_L / 2, CAIXA_A), (cx + CAIXA_L / 2, CAIXA_A), (cx + CAIXA_L / 2, h), (cx - CAIXA_L / 2, h))


def shta(W=620):
    """Ⱋ Oitava Runa d'A Roda da Fortuna: o "Ш" reto e largo encaixado direto em cima de uma caixa baixa (a barra de baixo do Ш é o
    teto da caixa; 3 versões revisadas pelo autor, 02/12)."""
    return uniao(linha((h, 700), (h, CAIXA_A), (W - h, CAIXA_A), (W - h, 700)), linha((W / 2, 700), (W / 2, CAIXA_A)), caixa_de_baixo(W / 2))


def mundo_16(W=560):
    """Ⱍ Décima Sexta Runa d'O Mundo: a mesma lógica da Ⱋ: o trapézio (pernas abertas para baixo, barra de cima e de baixo) encaixado
    em cima da mesma caixa, com uma linha em pé no meio, da barra de cima até o teto da caixa (4 versões revisadas pelo autor, 02/12)."""
    return uniao(linha((130, 700), (h, CAIXA_A), (W - h, CAIXA_A), (W - 130, 700)), linha((105, 590), (W - 105, 590)),
                 caixa_de_baixo(W / 2), linha((W / 2, 590), (W / 2, CAIXA_A)))


def libra(yl=200, perna=45, pe=275):
    """♎ Quarta Runa d'A Justiça: a linha de baixo e, perto dela, a linha de cima com o "Ω" no meio, que vira um losango aberto
    embaixo, grande: as pontas dos lados chegam à largura das linhas (a ponta do canto passa h·√2 do eixo). 2 versões, 02/12."""
    v = h * math.sqrt(2)
    r = 350 - v
    cy = yl + perna + (pe - v)
    cima = linha((0, yl), (pe, yl), (pe, yl + perna), (v, cy), (350, cy + r), (700 - v, cy), (700 - pe, yl + perna), (700 - pe, yl), (700, yl))
    return uniao(cima, linha((0, h), (700, h)))


def armenio_feh():
    """Ֆ Sétima Runa d'A Temperança: a haste em pé; em volta dela, 4 linhas formam duas barrigas de três lados (a haste é o terceiro):
    a de cima à esquerda, a de baixo à direita; e, do pé da haste, a linha que sobe para a esquerda na mesma inclinação da linha de
    baixo da barriga da direita, espelhada (4 versões, 02/12). As pontas das linhas terminam dentro da haste."""
    k = (190 - 25) / (450 - 250)
    return uniao(linha((250, 0), (250, 700)), linha((250, 675), (50, 525), (250, 370), (450, 190), (250, 25)), linha((250, 25), (50, 25 + 200 * k)))


def ol_chiki_bh(f=0.45):
    """ᱵ Décima Segunda Runa d'A Temperança: o círculo vira losango, cortado pela haste em pé; como no original, duas aberturas
    simétricas: a metade da esquerda sai do topo da haste e para antes do pé, a da direita sai do pé e para antes do topo. A haste
    passa um pouco das pontas do losango (topo e pé retos, sem degrau)."""
    r = 350 - h
    e = h * 0.71
    return uniao(linha((350, 350 + r), (350 - r, 350), (350 - r + f * r, 350 - f * r)), linha((350, 350 - r), (350 + r, 350), (350 + r - f * r, 350 + f * r)),
                 linha((350, 350 + r + e), (350, 350 - r - e)))


def losango_cortado(corte=0.70, espelhado=False):
    """Um losango com a ponta da direita cortada (aberto à direita; `espelhado` = aberto à esquerda), como uma linha só. Base da 𑫐,
    da ☽ e da 𑫋 (o autor, 02/12). Devolve (forma, ponta de cima do corte, ponta de baixo do corte, ponta oposta)."""
    r = 350 - h
    s = -1 if espelhado else 1
    cima, baixo = (350 + s * corte * r, 350 + (1 - corte) * r), (350 + s * corte * r, 350 - (1 - corte) * r)
    oposta = (350 - s * r, 350)
    return linha(cima, (350, 350 + r), oposta, (350, 350 - r), baixo), cima, baixo, oposta


def estrela_11(corte=0.70):
    """𑫐 Décima Primeira Runa d'A Estrela: o losango com a ponta da direita cortada e a linha em pé no centro (passando um pouco das
    pontas, para o topo e o pé ficarem retos)."""
    r = 350 - h
    return uniao(losango_cortado(corte)[0], linha((350, 350 + r + h * 0.71), (350, 350 - r - h * 0.71)))


def diabo_12(corte=0.70):
    """𑫋 Décima Segunda Runa d'O Diabo (o "e"): o mesmo losango cortado e a linha da ponta de cima do corte até a ponta da esquerda."""
    forma, cima, _, oposta = losango_cortado(corte)
    return uniao(forma, linha(cima, oposta))


def entre(forma, y0=0, y1=700):
    """Corta a forma na horizontal (pontas retas em pé, como nas letras sem serifa)."""
    return forma.intersection(box(-2000, y0, 3000, y1))


# Runas que já estavam no site com o desenho da Noto, sem as "serifas" (o autor, 02/12)
def estrela_12():
    """🜎 Décima Segunda Runa d'A Estrela: o triângulo e as três pernas, sem os pés."""
    tri = anel((40, 300), (300, 700 - h), (560, 300))
    pernas = uniao(linha((200, 300), (60, -100)), linha((300, 300), (300, -100)), linha((400, 300), (540, -100)))
    return uniao(tri, entre(pernas, 0, 300))


def diabo_5():
    """🝪 Quinta Runa d'O Diabo: o V e o Λ cruzados, sem os pés."""
    return entre(uniao(linha((-60, 800), (375, 100), (810, 800)), linha((-60, -100), (375, 617), (810, -100))), 0, 700)


def enforcado_2():
    """🝀 Segunda Runa d'O Enforcado: a base, a haste e o V, sem o T de cima nem as pontas da base."""
    return uniao(linha((40, h), (760, h)), linha((400, 0), (400, 700)), entre(linha((110, 640), (400, h), (690, 640)), 0, 540))


def enforcado_1():
    """𑢾 Primeira Runa d'O Enforcado: a haste sem a bandeira de cima, o pé e a diagonal."""
    return uniao(linha((h, 700), (h, 110), (520, 30)), linha((h + 20, 140), (560, 580)))


# As japonesas (o autor, 02/12): o desenho da Noto Sans JP com as curvas endireitadas, os ângulos de cada linha mantidos, as pontas retas
# e sem as pontinhas que passavam dos traços. Coordenadas medidas na Noto já encaixada na caixa.
def mundo_6():
    """山 Sexta Runa d'O Mundo: as pernas acabam no traço de baixo."""
    return Polygon([(328, 700), (389, 700), (389, 125), (616, 125), (616, 529), (676, 529), (676, 64), (50, 64), (50, 528), (110, 528), (110, 125), (328, 125)])


def lua_10():
    """世 Décima Runa d'A Lua: a perna da esquerda e as duas de dentro acabam nos traços."""
    return Polygon(
        [(166, 513), (166, 683), (224, 683), (224, 513), (367, 513), (367, 700), (424, 700), (424, 513), (569, 513), (569, 691), (626, 691), (626, 513),
         (745, 513), (745, 457), (626, 457), (626, 243), (367, 243), (367, 457), (224, 457), (224, 112), (719, 112), (719, 57), (166, 57), (166, 457),
         (50, 457), (50, 513)],
        [[(424, 296), (569, 296), (569, 457), (424, 457)]],
    )


def eremita_3():
    """虫 Terceira Runa d'O Eremita: a caixa sem as pontinhas de baixo, o traço de baixo inclinado e o ponto reto."""
    return uniao(anel((138, 322), (138, 553), (640, 553), (640, 322)), linha((384, 700), (384, 83)), linha((50, 71), (640, 92)),
                 Polygon([(548, 218), (600, 240), (724, 26), (670, 0)]))


def forca_2():
    """弓 Segunda Runa d'A Força: a perna inclinada sem a pontinha, e a curva de baixo em duas retas com os ângulos da Noto."""
    return linha((68, 672), (597, 672), (597, 482), (143, 482), (100, 304), (636, 304), (594, 33), (345, 33))


def temperanca_2():
    """平 Segunda Runa d'A Temperança: os dois pontos retos."""
    corpo = Polygon([(90, 700), (740, 700), (740, 640), (448, 640), (448, 350), (787, 350), (787, 290), (448, 290), (448, 0), (385, 0), (385, 290),
                     (50, 290), (50, 350), (385, 350), (385, 640), (90, 640)])
    return uniao(corpo, Polygon([(150, 585), (207, 600), (285, 415), (225, 395)]), Polygon([(628, 606), (692, 587), (592, 392), (538, 410)]))



def amantes_1():
    """心 Primeira Runa d'Os Amantes: os três pontos e o gancho em retas, com as pontas cortadas de frente; a perna da esquerda mais alta."""
    return uniao(linha((166, 420), (76, 127)), linha((292, 680), (558, 546)), linha((616, 437), (733, 149)),
                 linha((298, 570), (298, 28), (594, 28), (609, 204)))



def diabo_13():
    """𐅥 Décima Terceira Runa d'O Diabo: a barra de cima, a haste, o ">" saindo direto da haste (em cima e no pé) e o traço do meio
    passando pela ponta do ">"."""
    topo = 700 - h
    meio = (topo + h) / 2
    ponta = 387 + (topo - meio)  # 45°
    return uniao(linha((50, topo), (ponta + 20, topo)), linha((387, 700), (387, 0)), linha((387, topo), (ponta, meio), (387, h)),
                 linha((387, meio), (ponta + 210, meio)))



def estrela_2():
    """✧ Segunda Runa d'A Estrela: a estrela de quatro pontas em contorno, com os lados retos (cintura média, escolha do autor)."""
    c, r, k = 350, 350, 100
    return anel((c, c + r), (c + k, c + k), (c + r, c), (c + k, c - k), (c, c - r), (c - k, c - k), (c - r, c), (c - k, c + k))



def estrela_3():
    """🜨 Terceira Runa d'A Estrela: o círculo com a cruz vira o losango com a cruz ligando as pontas."""
    r = 350 - h
    return uniao(losango(350, 350, r), linha((350, 350 + r), (350, 350 - r)), linha((350 - r, 350), (350 + r, 350)))



def estrela_9():
    """夕 Nona Runa d'A Estrela: cada curva da Noto vira uma reta (o tracinho do meio acaba no traço grande)."""
    return uniao(linha((360, 692), (75, 346)), linha((245, 552), (620, 552), (97, 28)), linha((250, 395), (370, 301)))



def estrela_13():
    """Ⰾ Décima Terceira Runa d'A Estrela: como na Noto, duas caixas no chão separadas por um vão aberto embaixo e a caixa de cima
    apoiada nelas, com as quinas retas."""
    return uniao(anel((94, 38), (94, 366), (364, 366), (364, 38)), anel((601, 38), (601, 366), (870, 366), (870, 38)),
                 anel((364, 366), (364, 661), (601, 661), (601, 366)))



def lua_2():
    """♆ Segunda Runa d'A Lua: como no círculo mágico "Alterar Memórias" do autor (02/12), a haste longa, mais alta que os dentes, e o
    garfo de fundo reto, sem setas e sem a barra de baixo."""
    return uniao(linha((179 + h, 700), (179 + h, 0)), linha((h, 649), (h, 447), (358 + h, 447), (358 + h, 649)))



def lua_7():
    """水 Sétima Runa d'A Lua: cada curva vira uma reta; os dois traços da direita soltos (da haste e um do outro, onde o autor pôs) e
    a haste sem o gancho de baixo."""
    return uniao(linha((410, 700), (410, 0)), linha((70, 479), (305, 479), (74, 98)), linha((505, 398), (744, 92)), linha((664, 597), (548, 487)))



def lua_11():
    """ᚠ Décima Primeira Runa d'A Lua: os galhos em quarto de círculo viram diagonais a 45° até o topo (o ᚠ das runas antigas)."""
    return uniao(linha((94, 700), (94, 0)), entre(uniao(linha((94, 472), (400, 778)), linha((94, 285), (600, 791))), 0, 700))



def lua_15():
    """♊ Décima Quinta Runa d'A Lua: as barras curvas de cima e de baixo viram retas, e as duas hastes entre elas."""
    return uniao(linha((50, 700 - h), (680, 700 - h)), linha((50, h), (680, h)), linha((194, 700 - h), (194, h)), linha((536, 700 - h), (536, h)))



def lua_18():
    """月 Décima Oitava Runa d'A Lua: a perna da esquerda desce reta e a curva vira diagonal; a da direita desce e vira para a esquerda
    no pé (o gancho, em quina); as três barras deitadas."""
    return uniao(linha((197, 700), (197, 330), (72, 22)), linha((197, 672), (656, 672), (656, 36), (470, 36)), linha((197, 478), (656, 478)),
                 linha((178, 283), (656, 283)))



def sol_7():
    """ፔ Sétima Runa d'O Sol: a barra de cima reta (sem as pontas curvadas), a haste e a barriga de baixo como um ">" saindo direto da
    haste (a ponta no meio-termo entre a largura da barriga da Noto e os 45°, escolha do autor)."""
    meio = (226 + h) / 2
    return uniao(linha((50, 700 - h), (610, 700 - h)), linha((330, 700), (330, 0)), linha((330, 226), ((554 + 330 + (226 - h) / 2) / 2, meio), (330, h)))



def sol_8():
    """P Oitava Runa d'O Sol (no código U+E005, para a letra P digitada continuar letra): a haste e a barriga QUADRADA (1:1), do lado
    = a média da largura e da altura da bandeira da ᚹ (Quinta Runa d'A Roda da Fortuna), escolha do autor."""
    L = (300 + (700 - 225)) / 2
    return uniao(linha((h, 700), (h, 0)), linha((h, 700 - h), (L - h, 700 - h), (L - h, 700 - L + h), (h, 700 - L + h)))



def sol_10():
    """Ꮨ Décima Runa d'O Sol: a barra de cima com a aba em pé na ponta esquerda, a haste da direita e a curva virando uma diagonal até o
    pé, que termina deitada (sem o caracol)."""
    return uniao(linha((205, 520), (205, 700 - h), (688, 700 - h)), linha((546, 700), (546, 0)), linha((546, 450), (220, h), (50, h)))



def sol_13():
    """光 Décima Terceira Runa d'O Sol: os pontos de cima retos, a haste, a barra, a perna da esquerda numa reta (um pouco mais perto
    do centro que na Noto) e a da direita em quina, terminando deitada (sem a subidinha do fim)."""
    return uniao(linha((402, 700), (402, 384)), linha((65, 384), (745, 384)), linha((155, 653), (246, 465)), linha((659, 662), (557, 466)),
                 linha((330, 384), (108, 25)), linha((499, 384), (499, 30), (740, 30)))



def sol_16():
    """ｻ Décima Sexta Runa d'O Sol: a barra e a haste da esquerda retas (sem as pontinhas alargadas), a da direita desce reta e vira
    diagonal para a esquerda."""
    return uniao(linha((50, 492), (420, 492)), linha((155, 695), (155, 262)), linha((315, 700), (315, 330), (180, 27)))



def sol_19():
    """𑢴 Décima Nona Runa d'O Sol: o "U" com o fundo em ângulo (como a U, Sexta Runa d'O Eremita) e o traço deitado saindo da haste da
    direita no meio da altura."""
    return uniao(linha((220, 479), (553, 479)), linha((92, 700), (92, 200), (322, h), (553, 200), (553, 700)))



def julgamento_3():
    """D Terceira Runa d'O Julgamento (no código U+E006, para a letra D digitada continuar letra): a haste e a barriga em ponta (linhas
    deitadas em cima e embaixo fechando num ">")."""
    return uniao(linha((h, 700), (h, 0)), linha((h, 700 - h), (250, 700 - h), (480, 350), (250, h), (h, h)))



def julgamento_11():
    """🜏 Décima Primeira Runa d'O Julgamento: o ∞ vira dois losangos encostados pela ponta (os maiores), e a cruz dupla sai do encontro."""
    r = 190
    y2 = 2 * r + h + 110
    return uniao(losango(350 - r, r + h, r), losango(350 + r, r + h, r), linha((350, r + h), (350, 700)), linha((200, 630), (500, 630)),
                 linha((200, y2), (500, y2)))



def julgamento_14():
    """𑫏 Décima Quarta Runa d'O Julgamento: o "C" vira um "<" com os braços a 45°, e o fim de cada braço é um lado de um losango (a
    ponta da gota da Noto vira a quina de dentro do losango)."""
    r = 135
    xt = h + (700 - h - 350)
    return uniao(linha((xt, 700 - h), (h, 350), (xt, h)), losango(xt, 700 - h - r, r), losango(xt, h + r, r))



def julgamento_15():
    """Ⴇ Décima Quinta Runa d'O Julgamento: a curva da esquerda vira uma ponta em "<" (com as linhas deitadas, como o D espelhado), a
    haste da direita e o gancho em quinas saindo dela."""
    return uniao(anel((95, 350), (330, 662), (562, 662), (562, 38), (330, 38)), linha((562, 371), (798, 371), (798, 172)))



def julgamento_16():
    """Ⴤ Décima Sexta Runa d'O Julgamento: os braços descem retos e se encontram num V em cima da haste (03/12: o "U" de quinas retas
    ficava igual à 🝘, Décima Segunda d'A Morte)."""
    return uniao(linha((320, 276), (320, 0)), linha((94, 700), (94, 470), (320, 276), (545, 470), (545, 700)))



def julgamento_17():
    """Ꮵ Décima Sétima Runa d'O Julgamento: as duas hastes sem serifas; o arco vira uma diagonal saindo da haste da esquerda e uma barra
    deitada que termina reta (sem o caracol)."""
    return uniao(linha((172, 700), (172, 0)), linha((537, 424), (537, 0)), linha((172, 262), (330, 424), (800, 424)))



def julgamento_20():
    """𑢿 Vigésima Runa d'O Julgamento: a bandeira de cima, a haste e o pé retos; o arco sai deitado da haste e desce reto até o chão."""
    return uniao(linha((395, 661), (192, 661), (192, 49), (50, 49)), linha((192, 442), (630, 442), (630, h)))



def mundo_10():
    """⑄ Décima Runa d'O Mundo: o desenho da Noto com as quinas e as pontas retas."""
    return uniao(linha((h, 420), (h, 700 - h), (560 - h, 700 - h), (560 - h, 420)), linha((h, 285), (h, h), (560 - h, h), (560 - h, 285)),
                 linha((280, 700), (280, 0)))



def mundo_11():
    """ク Décima Primeira Runa d'O Mundo: cada curva da Noto vira uma reta."""
    return uniao(linha((369, 689), (77, 336)), linha((252, 548), (640, 548), (160, 27)))



def mundo_14():
    """Ⱌ Décima Quarta Runa d'O Mundo: o "U" vira um V e a barriga uma bandeira triangular com a linha de cima deitada, voltando em
    diagonal até a linha inclinada."""
    xb = 385 + (700 - 369) * (545 - 385) / (700 - h)
    xt = 385 + h * (545 - 385) / (700 - h)
    return uniao(linha((385, 700), (545, h), (712, 700)), linha((xt, 700 - h), (95, 700 - h), (xb, 369)))



def mundo_17():
    """Ⰵ Décima Sétima Runa d'O Mundo: o losango cortado da ☽/𑫐/𑫋, aberto à esquerda como o "Э", e a barra do meio (mais curta) até a
    ponta da direita."""
    forma, _, _, oposta = losango_cortado(espelhado=True)
    return uniao(forma, linha((350 - (350 - h) * 0.35, 350), oposta))


def mundo_19():
    """∞ Décima Nona Runa d'O Mundo: dois losangos encostados pela ponta."""
    r = 230
    return uniao(losango(r, r, r - h), losango(3 * r - 2 * h, r, r - h))



def lua_3():
    """ட Terceira Runa d'A Lua: o "L" da Noto Sans Tamil (aprovada só com a grossura do traço; desenhada aqui para não trazer a família
    Tamil inteira para as runas)."""
    return linha((h, 700), (h, h), (740, h))



def torre_6():
    """Sexta Runa d'A Torre (no código U+E007, para o ⬡ seguir sendo a Décima Primeira d'A Temperança): o hexágono fino e em pé com a
    linha curta no centro, como o símbolo no peito do Trakaskata (o autor, 03/12)."""
    c, w = 350, 210
    hexa = anel((c, 700 - h), (c + w, 700 - h - w * 0.6), (c + w, h + w * 0.6), (c, h), (c - w, h + w * 0.6), (c - w, 700 - h - w * 0.6))
    return uniao(hexa, linha((c, 460), (c, 240)))



def sol_11():
    """Ⰱ Décima Primeira Runa d'O Sol: com as quinas retas; a barra do meio continua levemente inclinada, como na Noto."""
    return uniao(linha((94, 700), (94, 39), (674, 39)), linha((654, 700), (654, 381), (94, 337)), linha((374, 700), (374, 359)))


def justica_7():
    """𐦚 Sétima Runa d'A Justiça: a espiral em quinas retas e a barra de cima reta."""
    return uniao(linha((70, 670), (805, 670)), linha((82, 0), (82, 517), (790, 517), (790, 46), (407, 46), (407, 340)))


def forca_7():
    """⼒ Sétima Runa d'A Força (力): a barra, a linha inclinada inteira (pouco inclinada, escolha do autor) cruzando a barra e o lado direito descendo com o
    gancho para a esquerda."""
    k = 0.3
    return uniao(linha((65, 510), (665, 510), (632, 40), (425, 40)), linha((300 + k * 210, 700), (300 - k * 468, 22)))



# (nome do glifo, código, desenho, nome da runa)
GEOMETRIAS = [
    ("uni2E38", 0x2E38, cruz_virada(), "Décima Runa d'O Diabo"),
    ("uni2642", 0x2642, marte(), "Segunda Runa d'O Imperador"),
    ("u10A7C", 0x10A7C, uniao(losango(100, 560, 140), linha((100, 0), (100, 420 + h)), linha((100, 330), (330, 330), (330, 0))),
     "Décima Primeira Runa d'O Diabo"),  # 𐩼: o losango em cima da haste e o gancho à direita
    ("uni2609", 0x2609, uniao(losango(350, 350, 350 - h), losango(350, 350, 85, cheio=True)), "Quinta Runa d'O Sol"),  # ☉
    ("u1F736", 0x1F736, sol_6(), "Sexta Runa d'O Sol"),
    ("uni262E", 0x262E, uniao(losango(350, 350, 350 - h), linha((350, h), (350, 700 - h)), linha((350, 350), (175, 175)), linha((350, 350), (525, 175))),
     "Terceira Runa d'A Temperança"),  # ☮: o símbolo da paz dentro do losango
    ("uni2645", 0x2645, urano(), "Nona Runa d'O Eremita"),
    ("uni2641", 0x2641, uniao(losango(230, 220, 220 - h), linha((230, 440), (230, 700)), linha((100, 600), (360, 600))), "Nona Runa d'O Mundo"),  # ♁
    ("uni13EB", 0x13EB, uniao(losango(350, 350, 350 - h), linha((60, 390), (330, 390), (330, 310), (640, 310))),
     "Décima Oitava Runa d'O Julgamento"),  # Ꮻ: losango com a linha em degrau
    ("uni13AD", 0x13AD, julgamento_19(), "Décima Nona Runa d'O Julgamento"),
    ("uni13D6", 0x13D6, enforcado_4(), "Quarta Runa d'O Enforcado"),
    ("uni042E", 0x042E, uniao(linha((h, 0), (h, 700)), linha((0, 350), (140, 350)), losango(450, 350, 350 - h)), "Quinta Runa d'O Enforcado"),  # Ю
    ("uni03A9", 0x03A9, omega(), "Primeira Runa d'A Roda da Fortuna"),
    ("u1F724", 0x1F724, roda_3(), "Terceira Runa d'A Roda da Fortuna"),
    ("uni237E", 0x237E, sino(), "Segunda Runa d'O Eremita"),
    ("uni26B7", 0x26B7, quiron(), "Primeira Runa d'A Carruagem"),
    ("uni2355", 0x2355, eremita_4(), "Quarta Runa d'O Eremita"),
    ("uni2661", 0x2661, coracao(), "Segunda Runa d'Os Amantes"),
    ("uni06DE", 0x06DE, estrela_de_8(), "Quarta Runa d'A Roda da Fortuna"),
    # 02/12 em diante: as que faltavam da planilha, uma por uma, cada uma aprovada pelo autor antes de entrar
    ("u1099D", 0x1099D, olho_de_horus(), "Terceira Runa d'O Hierofante"),
    ("uni2713", 0x2713, linha((40, 330), (220, 40), (600, 690)), "Quarta Runa d'O Hierofante"),  # ✓: duas retas, canto em ponta
    ("uni20AA", 0x20AA, shekel(), "Sexta Runa d'Os Amantes"),
    # 𑢫: o "П" com o teto inclinado, a ponta da esquerda a ~3/4 da altura (2ª versão, o autor pediu o teto mais inclinado)
    ("u118AB", 0x118AB, uniao(linha((h, 0), (h, 520), (470, 669)), linha((470, 700), (470, 0))), "Quarta Runa d'A Carruagem"),
    ("uni304F", 0x304F, linha((400, 690), (70, 380), (440, 10)), "Quinta Runa d'A Carruagem"),  # く: o canto curvo vira ponta
    # Sexta Runa d'O Eremita: o "U" com o fundo em ângulo de duas linhas. Mora no U+E001 (uso privado), NÃO na letra U: assim o "U" que
    # alguém digita num comentário continua letra (ideia do autor, 02/12; o mesmo vale para as outras runas que são letras do teclado)
    ("uniE001", 0xE001, linha((h, 700), (h, 250), (240, h), (480 - h, 250), (480 - h, 700)), "Sexta Runa d'O Eremita"),
    ("u121EB", 0x121EB, cinco_quadrados(), "Sexta Runa d'A Roda da Fortuna"),
    # aprovadas, esperando a publicação de todas juntas (pedido do autor, 02/12): ainda não estão em RUNES
    ("uni2C1B", 0x2C1B, shta(), "Oitava Runa d'A Roda da Fortuna"),
    ("uni2C1D", 0x2C1D, mundo_16(), "Décima Sexta Runa d'O Mundo"),  # já está em RUNES (era o desenho da Noto); troca na publicação
    ("uni264E", 0x264E, libra(), "Quarta Runa d'A Justiça"),
    # 𖩐: 3 linhas, a vertical até o meio e o ">" em cima, estreito (o autor pediu mais simples e depois a "barriga" mais estreita)
    ("u16A50", 0x16A50, linha((h, 0), (h, 330), (270, 515), (h, 700)), "Nona Runa d'A Justiça"),
    # ♇: a mesma "barriga" estreita saindo da haste, que é uma linha só com ela (o canto de cima em ponta), e a base do "L"
    ("uni2647", 0x2647, uniao(linha((h, 0), (h, 700 - h), (270, (700 - h + 330) / 2), (h, 330)), linha((0, h), (440, h))),
     "Sétima Runa d'O Enforcado"),
    # ʔ: um "?" sem o ponto, com ângulos: a ponta da esquerda sobe ao topo, desce em ">" e a haste reta vai até embaixo
    ("uni0294", 0x0294, linha((40, 520), (200, 700 - h), (400, 500), (220, 320), (220, 0)), "Nona Runa d'O Enforcado"),
    # 火: a haste do meio, longa, abre-se em duas pernas retas (um "人") e os dois tracinhos dos lados descem para a esquerda (2 versões)
    ("uni706B", 0x706B, uniao(linha((350, 700), (350, 300)), linha((40, 20), (350, 300), (660, 20)), linha((190, 570), (110, 410)),
                              linha((600, 570), (500, 400))), "Segunda Runa d'A Morte"),
    # letras do teclado já retas, em códigos próprios (a letra digitada continua letra): V e Z, nas proporções das letras da fonte
    ("uniE003", 0xE003, linha((20, 700), (300, 15), (580, 700)), "Quarta Runa d'A Temperança"),       # V
    ("uniE004", 0xE004, linha((40, 700 - h), (560, 700 - h), (40, h), (580, h)), "Oitava Runa d'A Estrela"),  # Z
    ("uni0556", 0x0556, armenio_feh(), "Sétima Runa d'A Temperança"),
    # ㄘ: a barra de cima e o traço que a corta em três retas (desce para a esquerda, vira para a direita, desce para a esquerda)
    ("uni3118", 0x3118, uniao(linha((20, 560), (680, 560)), linha((370, 700), (230, 320), (590, 320), (400, 0))), "Oitava Runa d'A Temperança"),
    ("uni1C75", 0x1C75, ol_chiki_bh(), "Décima Segunda Runa d'A Temperança"),
    # Ⱊ: o "∩" alto à direita e a caixinha embaixo à esquerda (encostada na perna esquerda do ∩); os cantos redondos viram retos
    ("uni2C1A", 0x2C1A, linha((560, 0), (560, 700 - h), (300, 700 - h), (300, h), (h, h), (h, 300), (300, 300)), "Décima Quarta Runa d'A Temperança"),
    ("u11AD0", 0x11AD0, estrela_11(), "Décima Primeira Runa d'A Estrela"),
    ("uni263D", 0x263D, losango_cortado(espelhado=True)[0], "Décima Sétima Runa d'A Lua"),
    ("u11ACB", 0x11ACB, diabo_12(), "Décima Segunda Runa d'O Diabo"),
    ("u1F70E", 0x1F70E, estrela_12(), "Décima Segunda Runa d'A Estrela"),
    ("u1F76A", 0x1F76A, diabo_5(), "Quinta Runa d'O Diabo"),
    ("u1F740", 0x1F740, enforcado_2(), "Segunda Runa d'O Enforcado"),
    ("u118BE", 0x118BE, enforcado_1(), "Primeira Runa d'O Enforcado"),
    ("uni5C71", 0x5C71, mundo_6(), "Sexta Runa d'O Mundo"),
    ("uni4E16", 0x4E16, lua_10(), "Décima Runa d'A Lua"),
    ("uni866B", 0x866B, eremita_3(), "Terceira Runa d'O Eremita"),
    ("uni5F13", 0x5F13, forca_2(), "Segunda Runa d'A Força"),
    ("uni5E73", 0x5E73, temperanca_2(), "Segunda Runa d'A Temperança"),
    ("uni5FC3", 0x5FC3, amantes_1(), "Primeira Runa d'Os Amantes"),
    ("u10165", 0x10165, diabo_13(), "Décima Terceira Runa d'O Diabo"),
    ("uni2727", 0x2727, estrela_2(), "Segunda Runa d'A Estrela"),
    ("u1F728", 0x1F728, estrela_3(), "Terceira Runa d'A Estrela"),
    ("uni5915", 0x5915, estrela_9(), "Nona Runa d'A Estrela"),
    ("uni2C0E", 0x2C0E, estrela_13(), "Décima Terceira Runa d'A Estrela"),
    ("uni2646", 0x2646, lua_2(), "Segunda Runa d'A Lua"),
    ("uni6C34", 0x6C34, lua_7(), "Sétima Runa d'A Lua"),
    ("uni16A0", 0x16A0, lua_11(), "Décima Primeira Runa d'A Lua"),
    ("uni264A", 0x264A, lua_15(), "Décima Quinta Runa d'A Lua"),
    ("uni6708", 0x6708, lua_18(), "Décima Oitava Runa d'A Lua"),
    ("uni1354", 0x1354, sol_7(), "Sétima Runa d'O Sol"),
    ("uniE005", 0xE005, sol_8(), "Oitava Runa d'O Sol"),
    ("uni13D8", 0x13D8, sol_10(), "Décima Runa d'O Sol"),
    ("uni5149", 0x5149, sol_13(), "Décima Terceira Runa d'O Sol"),
    ("uniFF7B", 0xFF7B, sol_16(), "Décima Sexta Runa d'O Sol"),
    ("u118B4", 0x118B4, sol_19(), "Décima Nona Runa d'O Sol"),
    ("uniE006", 0xE006, julgamento_3(), "Terceira Runa d'O Julgamento"),
    ("u1F70F", 0x1F70F, julgamento_11(), "Décima Primeira Runa d'O Julgamento"),
    ("u11ACF", 0x11ACF, julgamento_14(), "Décima Quarta Runa d'O Julgamento"),
    ("uni10A7", 0x10A7, julgamento_15(), "Décima Quinta Runa d'O Julgamento"),
    ("uni10C4", 0x10C4, julgamento_16(), "Décima Sexta Runa d'O Julgamento"),
    ("uni13E5", 0x13E5, julgamento_17(), "Décima Sétima Runa d'O Julgamento"),
    ("u118BF", 0x118BF, julgamento_20(), "Vigésima Runa d'O Julgamento"),
    ("uni2444", 0x2444, mundo_10(), "Décima Runa d'O Mundo"),
    ("uni30AF", 0x30AF, mundo_11(), "Décima Primeira Runa d'O Mundo"),
    ("uni2C1C", 0x2C1C, mundo_14(), "Décima Quarta Runa d'O Mundo"),
    ("uni2C05", 0x2C05, mundo_17(), "Décima Sétima Runa d'O Mundo"),
    ("uni221E", 0x221E, mundo_19(), "Décima Nona Runa d'O Mundo"),
    ("uni0B9F", 0x0B9F, lua_3(), "Terceira Runa d'A Lua"),
    ("uniE007", 0xE007, torre_6(), "Sexta Runa d'A Torre"),
    ("uni2C01", 0x2C01, sol_11(), "Décima Primeira Runa d'O Sol"),
    ("u1099A", 0x1099A, justica_7(), "Sétima Runa d'A Justiça"),
    ("uni2F12", 0x2F12, forca_7(), "Sétima Runa d'A Força"),
]
