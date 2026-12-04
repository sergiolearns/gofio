# Gofio · los dibujos nuevos, también para lo genérico (BEDCA, TCAC, USDA) de datos/alimentos.json (G211).
# Solo cambia un dibujo genérico por uno más concreto de su familia; lo que ya tenía su dibujo se queda.
import json, sys, os, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dibujos_reglas import dibujo_de
ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'datos', 'alimentos.json')
j = json.load(open(ruta, encoding='utf-8'))
LIBRES = {'cuenco', 'envase', 'dulce', 'refresco', 'verdura', 'fruta', 'tuyo'}
HIJOS = {'yogur': {'yogur-fresa', 'yogur-griego', 'kefir', 'natillas', 'flan'}, 'pescado': {'atun-lata', 'salmon', 'gambas', 'mejillones', 'surimi'},
         'carne-cerdo': {'jamon', 'chorizo', 'salchicha', 'pavo-lonchas'}, 'carne': {'hamburguesa', 'albondigas'}, 'queso': {'queso-fresco', 'queso-rallado'},
         'galleta': {'bizcocho', 'magdalena', 'croissant', 'donut', 'barrita'}, 'leche': {'batido', 'leche-vegetal', 'nata', 'kefir'},
         'pan': {'pan-molde', 'tostada', 'croissant'}, 'legumbres': {'garbanzos', 'hummus'}, 'aceite': {'mantequilla'}, 'zumo': {'gazpacho'},
         'pollo': {'pollo-bandeja'}, 'arroz': {'paella', 'cuscus'}, 'pasta': {'lasana'}}
c = collections.Counter()
for x in j['alimentos']:
    nuevo = dibujo_de(x[1])
    if nuevo and nuevo != x[7] and (x[7] in LIBRES or nuevo in HIJOS.get(x[7], ())):
        c[(x[7], nuevo)] += 1; x[7] = nuevo
json.dump(j, open(ruta, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(sum(c.values()), 'cambiados;', 'cuenco:', sum(1 for x in j['alimentos'] if x[7] == 'cuenco'))
print(c.most_common(30))
