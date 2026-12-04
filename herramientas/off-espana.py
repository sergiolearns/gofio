# Gofio · la base del súper (G132, G210). Filtra el volcado CSV de Open Food Facts (ODbL) y deja lo que se vende en España
# con sus cuatro números por 100 g, la marca, los súper donde se vende, la ración de la etiqueta y un dibujo.
# Uso: python3 off-espana.py en.openfoodfacts.org.products.csv.gz super.json
# El volcado (unos 1,5 GB comprimido) se baja de https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz
import csv, gzip, json, re, sys, unicodedata, datetime
csv.field_size_limit(10**9)
ent, sal = sys.argv[1], sys.argv[2]
def norm(s): return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')

# Los súper, en el orden de su bit (la app los usa para buscar «mercadona yogur» o filtrar por súper).
SUPERS = [('mercadona', r'mercadona|hacendado|bosque verde|deliplus'), ('lidl', r'\blidl\b'), ('dia', r'\bdia\b|dia %'), ('carrefour', r'carrefour'),
          ('alcampo', r'alcampo|auchan'), ('eroski', r'eroski'), ('hiperdino', r'hiperdino|dinosol'), ('spar', r'\bspar\b'), ('aldi', r'\baldi\b'),
          ('consum', r'consum'), ('ahorramas', r'ahorramas'), ('el corte ingles', r'corte ingl|hipercor|supercor'), ('bm', r'\bbm\b'), ('caprabo', r'caprabo'),
          ('alteza', r'alteza'), ('masymas', r'masymas|mas y mas')]
# Marcas blancas: si no dice el súper pero la marca es suya, se sabe dónde se vende.
BLANCAS = {'hacendado': 'mercadona', 'bosque verde': 'mercadona', 'deliplus': 'mercadona', 'milbona': 'lidl', 'pilos': 'lidl', 'chef select': 'lidl',
           'solevita': 'lidl', 'cien': 'lidl', 'carrefour': 'carrefour', 'carrefour bio': 'carrefour', 'auchan': 'alcampo', 'alcampo': 'alcampo',
           'eroski': 'eroski', 'dia': 'dia', 'aldi': 'aldi', 'consum': 'consum', 'hiperdino': 'hiperdino', 'spar': 'spar', 'el corte ingles': 'el corte ingles'}

# El dibujo: por el nombre y, si no, por la categoría (herramientas/dibujos_reglas.py, G211).
import os, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dibujos_reglas import dibujo_de
sin_dibujo = collections.Counter()
def f(v):
    try:
        x = float(v)
        return x if x == x else None
    except Exception: return None

marcas, idx, out, vistos = [], {}, [], set()
n = esp = 0
# También vale el volcado ya filtrado y sin comprimir (zcat … | grep 'en:spain', con la cabecera delante): es mucho más rápido.
abrir = gzip.open if ent.endswith('.gz') else open
with abrir(ent, 'rt', encoding='utf-8', errors='replace', newline='') as fh:
    # El volcado trae algún carácter nulo suelto, que el lector de CSV no acepta: fuera.
    rd = csv.reader((l.replace('\0', '') for l in fh), delimiter='\t', quoting=csv.QUOTE_NONE)
    cab = next(rd); C = {k: i for i, k in enumerate(cab)}
    g = lambda row, k: row[C[k]] if k in C and C[k] < len(row) else ''
    for row in rd:
        n += 1
        if n % 500000 == 0: print(n, esp, len(out), flush=True)
        if 'en:spain' not in g(row, 'countries_tags'): continue
        esp += 1
        code = g(row, 'code').strip(); nom = re.sub(r'\s+', ' ', g(row, 'product_name')).strip()
        if not code or not nom or code in vistos: continue
        kcal = f(g(row, 'energy-kcal_100g'))
        if kcal is None:
            kj = f(g(row, 'energy-kj_100g')) or f(g(row, 'energy_100g'))
            kcal = kj / 4.184 if kj is not None else None
        p, c, gr = f(g(row, 'proteins_100g')), f(g(row, 'carbohydrates_100g')), f(g(row, 'fat_100g'))
        if kcal is None or p is None or c is None or gr is None: continue
        # Lo imposible fuera: más de 900 kcal o más de 100 g por 100 g, o la energía muy lejos de sus macros.
        if not (0 <= kcal <= 902 and 0 <= p <= 100 and 0 <= c <= 100 and 0 <= gr <= 100 and p + c + gr <= 105): continue
        est = 4 * p + 4 * c + 9 * gr
        if abs(kcal - est) > max(60, 0.35 * max(kcal, est)): continue
        vistos.add(code)
        m = (g(row, 'brands').split(',')[0].strip())[:40]
        if m:
            if m not in idx: idx[m] = len(marcas); marcas.append(m)
            mi = idx[m]
        else: mi = -1
        # Dónde se vende: lo que dice la ficha y, si es marca blanca, su súper.
        donde = norm(g(row, 'stores')) + ' ' + norm(m)
        bits = 0
        for k, (nombre, pat) in enumerate(SUPERS):
            if re.search(pat, donde) or BLANCAS.get(norm(m)) == nombre: bits |= 1 << k
        racion = f(g(row, 'serving_quantity'))
        racion = round(racion) if racion and 1 <= racion <= 1000 else 0
        pop = int(f(g(row, 'unique_scans_n')) or 0)
        if not dibujo_de(nom, g(row, 'categories_tags')): sin_dibujo[g(row, 'main_category_en') or '(sin categoría)'] += 1
        out.append([code, nom[:80], mi, round(kcal), round(p, 1), round(c, 1), round(gr, 1), dibujo_de(nom, g(row, 'categories_tags')), pop, bits, racion])
out.sort(key=lambda x: -x[8])
# Para que quepa en el móvil (G210): uno por nombre y marca (el más escaneado), y solo lo que alguien ha escaneado o se sabe
# en qué súper está. Lo demás lo sigue encontrando el código de barras, que pregunta a Open Food Facts.
uno = {}
for x in out:
    uno.setdefault((x[1].lower().strip(), x[2]), x)
out = [x for x in uno.values() if x[8] >= 1 or x[9]]
usadas = sorted({x[2] for x in out if x[2] >= 0})
nuevo = {m: k for k, m in enumerate(usadas)}
marcas = [marcas[m] for m in usadas]
for x in out: x[2] = nuevo.get(x[2], -1)
json.dump({'fecha': datetime.date.today().isoformat(),
           'fuente': 'Open Food Facts (world.openfoodfacts.org), productos vendidos en España. Licencia ODbL (base de datos) y DbCL (contenidos).',
           'campos': ['código', 'nombre', 'marca (índice)', 'kcal', 'proteína g', 'hidratos g', 'grasa g', 'dibujo', 'escaneos', 'súper (bits)', 'ración g'],
           'supers': [s for s, _ in SUPERS], 'marcas': marcas, 'productos': out},
          open(sal, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('filas', n, 'españa', esp, 'guardados', len(out), 'marcas', len(marcas), flush=True)
from collections import Counter
d = Counter(x[7] or 'envase' for x in out)
print('dibujos', len(d), 'sin dibujo propio', d['envase'], 'de', len(out), flush=True)
print('más usados', d.most_common(15))
print('sin dibujo, por categoría', sin_dibujo.most_common(40))
