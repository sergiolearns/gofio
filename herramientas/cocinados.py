# v1.2.8 (G256) · Lo cocinado en datos/alimentos.json: se puede ejecutar varias veces (deja siempre lo mismo).
#
# 1. Corrige filas de BEDCA cuyos números no son de lo que dice el nombre (ya venían así en la descarga de BEDCA,
#    investigacion/gofio-bedca.json): «Arroz, hervido» con 392 kcal, «Lenteja, hervida» con 331 y «Judías blancas,
#    cocidas» con 323 traen los números del grano seco; «Garbanzo, hervido» (359) y «Garbanzo, en conserva» (32) no
#    cuadran con sus propios macros. Se sustituyen por el mismo alimento de USDA SR Legacy, con su fdcId.
#    El id se queda igual, para que lo ya apuntado siga encontrando su alimento.
# 2. Añade lo cocinado de diario que faltaba (USDA SR Legacy).
# 3. Escribe «pares»: [crudo, ya hecho], para el selector «Ya hecho / En crudo» al apuntar.
#
# USDA: hidratos disponibles = hidratos por diferencia − fibra (como en base-alimentos.py). Valores por 100 g,
# consultados en FoodData Central (api.nal.usda.gov, SR Legacy) el 7 dic 2026.
import json

RUTA = 'datos/alimentos.json'
# fdcId: (nombre en Gofio, kcal, proteína, hidratos por diferencia, grasa, fibra, dibujo)
USDA = {
    168878: ('Arroz blanco, cocido', 130, 2.69, 28.2, 0.28, 0.4, 'arroz'),               # Rice, white, long-grain, regular, enriched, cooked
    169737: ('Pasta, cocida', 158, 5.8, 30.9, 0.93, 1.8, 'pasta'),                        # Pasta, cooked, enriched, without added salt
    170118: ('Papas fritas congeladas, hechas al horno o en freidora de aire', 168, 2.66, 28.7, 5.22, 2.6, 'papa-frita'),  # Potatoes, french fried, all types, salt not added in processing, frozen, oven-heated
    175203: ('Judías blancas, cocidas', 139, 9.73, 25.1, 0.35, 6.3, 'legumbres'),        # Beans, white, mature seeds, cooked, boiled, without salt
    172421: ('Lenteja, cocida', 116, 9.02, 20.1, 0.38, 7.9, 'legumbres'),                # Lentils, mature seeds, cooked, boiled, without salt
    173757: ('Garbanzo, cocido', 164, 8.86, 27.4, 2.59, 7.6, 'garbanzos'),               # Chickpeas, mature seeds, cooked, boiled, without salt
    173801: ('Garbanzo, en conserva, escurrido', 138, 7.04, 22.9, 2.47, 6.3, 'garbanzos'),  # Chickpeas, mature seeds, canned, drained, rinsed in tap water
    168917: ('Quinoa, cocida', 120, 4.4, 21.3, 1.92, 2.8, 'cuscus'),                      # Quinoa, cooked
    175194: ('Frijol rojo, cocido', 127, 8.67, 22.8, 0.5, 7.4, 'legumbres'),              # Beans, kidney, red, mature seeds, cooked, boiled, without salt
}
# Filas de BEDCA que se corrigen con USDA (id que se queda → fdcId).
CORRIGE = {'b2661': 168878, 'b2199': 175203, 'b2200': 172421, 'b2192': 173757, 'b2191': 173801}
# Lo nuevo (id u + fdcId).
NUEVOS = [169737, 170118, 168917, 175194]
# Nombres más claros para el crudo de su pareja.
RENOMBRA = {'b2660': 'Arroz blanco, crudo', 'b2405': 'Papas fritas congeladas, sin hacer'}
PARES = [
    ('b2660', 'b2661'),      # arroz blanco
    ('b904', 'b1009'),       # arroz integral
    ('b1117', 'u169737'),    # pasta
    ('b1074', 'b1076'),      # pasta integral
    ('b1118', 'b1072'),      # pasta con huevo
    ('b2403', 'b2404'),      # patata
    ('b2405', 'u170118'),    # papas fritas congeladas
    ('tB071', 'tB070'),      # papa criolla
    ('tB107', 'tB106'),      # yuca
    ('tB089', 'tB088'),      # plátano hartón maduro
    ('tB092', 'tB091'),      # plátano hartón verde
    ('b899', 'b2199'),       # judías blancas
    ('b1065', 'b2200'),      # lenteja
    ('b1020', 'b2192'),      # garbanzo
    ('b1083', 'u168917'),    # quinoa
    ('b994', 'b2297'),       # pechuga de pollo (cruda / a la plancha)
    ('b993', 'b992'),        # muslo de pollo
    ('b2292', 'b980'),       # pollo entero
    ('b2259', 'b688'),       # lomo de cerdo
    ('b1021', 'b961'),       # solomillo de cerdo
    ('b1029', 'b984'),       # solomillo de ternera
    ('b2127', 'b2126'),      # huevo (fresco / hervido)
]


def fila(id_, fdc):
    n, kcal, p, hc, gr, fi, dib = USDA[fdc]
    return [id_, n, kcal, round(p, 1), round(max(0, hc - fi), 1), round(gr, 1), 'u', dib, None]


base = json.load(open(RUTA, encoding='utf-8'))
L = base['alimentos']
por_id = {x[0]: x for x in L}
for id_, fdc in CORRIGE.items():
    vieja = por_id[id_]
    nueva = fila(id_, fdc)
    nueva[8] = vieja[8]  # el tamaño (si lo tenía) se queda
    vieja[:] = nueva
for fdc in NUEVOS:
    id_ = f'u{fdc}'
    if id_ in por_id:
        por_id[id_][:] = fila(id_, fdc)
    else:
        x = fila(id_, fdc)
        L.append(x)
        por_id[id_] = x
for id_, n in RENOMBRA.items():
    por_id[id_][1] = n
for c, h in PARES:
    assert c in por_id and h in por_id, (c, h)
base['pares'] = [list(p) for p in PARES]
base['nota'] = (base['nota'].split(' v1.2.8')[0]
                + ' v1.2.8: «pares» = [crudo, ya hecho]; lo cocinado corregido o añadido con USDA SR Legacy (herramientas/cocinados.py).')
json.dump(base, open(RUTA, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(L), 'alimentos;', len(PARES), 'pares')
