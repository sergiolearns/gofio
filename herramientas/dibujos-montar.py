# Gofio · monta js/comida/dibujos.js: los 42 del tablero 22 (tal como están en el archivo) y los nuevos del tablero 48 (G211).
# Uso: python3 herramientas/dibujos-comida.py && python3 herramientas/dibujos-montar.py
import json, os, re
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ruta = os.path.join(raiz, 'js', 'comida', 'dibujos.js')
js = open(ruta, encoding='utf-8').read()
m = re.search(r'export const DIBUJOS = (\{.*?\});\n', js, re.S)
todos = json.loads(m.group(1))
nuevos = json.load(open(os.path.join(raiz, 'herramientas', 'dibujos-nuevos.json'), encoding='utf-8'))
todos.update(nuevos)
cab = ('// Dibujos de la comida (tableros 22 y 48, G128 y G211): ilustraciones de 48 × 48 con volumen, la familia del tostador.\n'
       '// La preparación cambia el dibujo. Los 42 primeros salieron de identidad/alma/lienzo (su generador no se guardó); los demás,\n'
       '// de herramientas/dibujos-comida.py. Se montan con herramientas/dibujos-montar.py: no editar a mano.\n')
resto = js[m.end():]
open(ruta, 'w', encoding='utf-8').write(cab + 'export const DIBUJOS = ' + json.dumps(todos, ensure_ascii=False) + ';\n' + resto)
print(len(todos), 'dibujos')
