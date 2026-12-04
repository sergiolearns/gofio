# Gofio · qué dibujo lleva cada alimento (G211). Primero por el nombre, de lo más concreto a lo más general; si el nombre no
# dice nada, por la categoría de Open Food Facts. Lo usan off-espana.py (los productos del súper) y dibujos-base.py (BEDCA, TCAC).
import re, unicodedata

def norm(s): return ''.join(c for c in unicodedata.normalize('NFD', (s or '').lower()) if unicodedata.category(c) != 'Mn')

NOMBRE = [
    # lo de casa y lo que no tenía dibujo (G211)
    (r'\bgofio', 'gofio'), (r'hojaldre|masa (de |para |quebrada|brisa|filo)|pate (feuilletee|brisee|sablee)|base (de |para )?pizza|pizza dough|puff pastry', 'masa'),
    (r'crepe|crep\b|galettes? (de sarrasin|bretonne)|tortitas? americanas|pancake|tortitas? para', 'crepe'),
    (r'tartines|craquant|crispbread|\btoasts?\b|biscottes?', 'tostada'),
    (r'^harina|harina de|farine|flour|farina|levadura|maicena|maizena|pan rallado|sarraceno|sarrasin', 'harina'),
    (r'\bpate\b|foie|mousse de (pato|higado|oca)|bloc de|terrina|rillettes|sobrasada untable', 'pate'),
    (r'pepinillo|banderilla|encurtido|alcaparra|cebollitas|guindilla|pickle|cornichon|piparra', 'encurtidos'),
    (r'cuscus|couscous|bulgur|quinoa|\bmijo|semola|millet', 'cuscus'),
    (r'peanut butter|crema de cacahuete|nut butter|almond butter|pistachio spread|crema de (almendra|anacardo|pistacho)', 'crema-cacao'),
    (r'ensaladilla', 'papa-cocida'), (r'roscon|panettone|panetone|ensaimada', 'bizcocho'), (r'noodles|udon|yakisoba', 'pasta'),
    (r'gelatina|jelly', 'dulce'), (r'semillas|sesamo|\bchia\b|lino\b|girasol', 'frutos-secos'), (r'vinagre|vinaigre|vinegar', 'aceite'),
    (r'\bmousse', 'natillas'), (r'bouillon|broth|\bsoup', 'sopa'),
    # platos y cosas con nombre propio (antes que sus ingredientes)
    (r'tortilla (de patatas?|de papas?|espanola)', 'tortilla'), (r'pizza', 'pizza'), (r'lasan|canelon|musaka|moussaka', 'lasana'),
    (r'paella|arroz (a banda|negro|con (pollo|marisco|verduras))|risotto', 'paella'), (r'sushi|maki|nigiri|onigiri', 'sushi'),
    (r'croqueta|nugget|varitas de|empanad[oa]s? de pollo|rebozad|fingers', 'croquetas'), (r'empanadilla|empanada|samosa|pastel de carne', 'empanada'),
    (r'sandwich|bocadillo|sandwhich|club', 'sandwich'), (r'wrap|burrito|fajita|tortillas? de (trigo|maiz)|quesadilla|tacos?\b', 'wrap'),
    (r'gazpacho|salmorejo', 'gazpacho'), (r'hummus|humus', 'hummus'), (r'guacamole|aguacate', 'aguacate'),
    (r'\bsopa|crema de (verdura|calabaza|calabacin|puerro|zanahoria|champi|marisco|tomate)|caldo|pure de|consome|ramen', 'sopa'),
    (r'natilla|crema catalana|arroz con leche|postre lacteo|pudding|cuajada', 'natillas'), (r'\bflan', 'flan'),
    (r'hamburguesa|burger', 'hamburguesa'), (r'albondiga', 'albondigas'),
    # desayuno y bollos
    (r'pan de molde|pan molde|pan de sandwich|pan bimbo|pan tostado de molde', 'pan-molde'),
    (r'tostada|biscote|pan tostado|\bpicos?\b|regana|colines|grissini|tostas?\b|crackers?', 'tostada'),
    (r'tortitas? de (arroz|maiz|quinoa|espelta|trigo)|tortitas? (infladas|finas)|galletas de arroz|rice cakes?', 'tortitas'),
    (r'croissant|cruasan|napolitana|palmera|caracola', 'croissant'), (r'magdalena|muffin|cupcake|sobao', 'magdalena'),
    (r'donut|dona\b|rosquill|berlina', 'donut'), (r'bizcocho|plum ?cake|brownie|tarta|pastel\b|gofre', 'bizcocho'),
    (r'galleta|cookie|digestive|\bmaria\b|tosta rica|oreo|principe', 'galleta'),
    (r'barrita|barra (de cereales|proteica)|protein bar|\bbar\b', 'barrita'),
    (r'avena|porridge|gachas|copos de (avena|espelta)', 'avena'), (r'cereal|muesli|granola|corn ?flakes|krispies|choco ?(flakes|pillows)|copos', 'cereales'),
    # lácteos
    (r'kefir', 'kefir'), (r'skyr|griego|quark|yogur proteico|\+ ?proteina', 'yogur-griego'),
    (r'(yogur|yogurt|iogurte|bifidus).*(fresa|frutos rojos|frambuesa|cereza|melocoton|pina|macedonia|frutas?|platano|mango|limon|coco|vainilla|sabor)', 'yogur-fresa'),
    (r'mantequilla|margarina|ghee', 'mantequilla'), (r'\bnata\b|crema de leche|nata para|creme fraiche', 'nata'),
    (r'queso (fresco|de burgos|batido|cottage|crema|untar|para untar)|requeson|mozzarella|burrata|ricotta|philadelphia|cottage', 'queso-fresco'),
    (r'rallado|parmesano|grana padano|parmigiano', 'queso-rallado'), (r'queso|quesito|cheddar|emmental|gouda|manchego|brie|camembert|edam|havarti|feta', 'queso'),
    (r'bebida (de |vegetal)|leche de (avena|soja|almendra|arroz|coco)|bebida (soja|avena|almendra|arroz|coco)', 'leche-vegetal'),
    (r'batido|cacao soluble|cola ?cao|nesquik|chocolate a la taza|smoothie de leche', 'batido'),
    (r'yogur|yogurt|iogurte|bifidus|actimel|danacol|danone|petit', 'yogur'), (r'\bleche\b', 'leche'),
    # carne, pescado y proteína
    (r'jamon (cocido|york|de pavo)|pechuga de (pavo|pollo) (en lonchas|cocida|asada)|pavo|fiambre|mortadela|chopped|cocido extra', 'pavo-lonchas'),
    (r'jamon|serrano|iberico|paleta|cecina|lacon', 'jamon'),
    (r'chorizo|salchichon|fuet|lomo embuchado|sobrasada|morcilla|salami|longaniza|pepperoni|espetec', 'chorizo'),
    (r'salchicha|frankfurt|hot ?dog|bratwurst|wiener', 'salchicha'), (r'bacon|beicon|panceta|tocino', 'carne-cerdo'),
    (r'\batun|bonito|caballa|sardina|melva|berberecho|ventresca|en (aceite|escabeche)', 'atun-lata'), (r'salmon|trucha', 'salmon'),
    (r'gamba|langostino|camaron|carabinero', 'gambas'), (r'mejillon|almeja|navaja|berberecho', 'mejillones'), (r'surimi|palitos? de cangrejo|gula', 'surimi'),
    (r'tofu|tempeh|seitan|soja texturizada|heura', 'tofu'), (r'whey|proteina (en polvo|de suero)|isolate|protein powder|caseina|clear whey', 'proteina'),
    (r'pollo asado', 'pollo-asado'), (r'pollo|pechuga|muslo|contramuslo|alitas', 'pollo-bandeja'),
    (r'merluza|bacalao|pescado|lubina|dorada|calamar|pulpo|sepia|anchoa|boqueron|rape|lenguado|bacaladilla', 'pescado'),
    (r'ternera|vacuno|buey|cerdo|lomo|carne picada|filete|cordero|solomillo|chuleta|costilla', 'carne'),
    (r'huevo', 'huevo'),
    # verdura, legumbre y fruta
    (r'lechuga|ensalada|canonigo|rucula|espinaca|brotes|lollo|iceberg|escarola', 'lechuga'), (r'brocoli|coliflor|romanesco', 'brocoli'),
    (r'zanahoria', 'zanahoria'), (r'pimiento|piquillo|padron', 'pimiento'), (r'cebolla|puerro|\bajo\b|chalota', 'cebolla'),
    (r'champinon|seta|boletus|shiitake|hongo', 'champinon'), (r'\bmaiz|millo', 'maiz'), (r'garbanzo', 'garbanzos'),
    (r'lenteja|alubia|judia blanca|frijol|habas?\b|soja\b', 'legumbres'), (r'aceituna|oliva negra|olivas', 'aceitunas'),
    (r'fresa|freson', 'fresa'), (r'\buvas?\b|pasas', 'uvas'), (r'\bpina\b', 'pina'), (r'sandia|melon', 'sandia'), (r'kiwi', 'kiwi'),
    (r'mango|papaya|maracuya', 'mango'), (r'melocoton|nectarina|albaricoque|paraguayo', 'melocoton'), (r'\bpera\b', 'pera'),
    (r'platano|banana', 'platano'), (r'naranja|mandarina|limon|pomelo', 'naranja'), (r'manzana|frutas?\b|cereza|arandano|frambuesa', 'fruta'),
    # dulce y picoteo
    (r'crema de cacao|nocilla|nutella|crema de avellana|untable de cacao', 'crema-cacao'), (r'turron|mazapan|polvoron|mantecado', 'turron'),
    (r'mermelada|confitura|compota', 'mermelada'), (r'\bmiel\b|sirope|siropes', 'miel'), (r'helado|sorbete|polo\b|cornetto|magnum', 'helado'),
    (r'gominola|golosina|caramelo|regaliz|chuche|gummy|haribo', 'gominolas'), (r'nachos|tortilla chips|doritos|totopos', 'nachos'),
    (r'palomitas|popcorn', 'palomitas'), (r'patatas? fritas|chips|papas fritas|snack|aperitivo|cortezas|gusanitos|ganchitos', 'papa-bolsa'),
    (r'chocolate|bombon|cacao|kitkat|chocolatina|praline', 'chocolate'),
    (r'almendra|nuez|nueces|cacahuete|avellana|pistacho|anacardo|frutos secos|pipas|macadamia|mix de', 'frutos-secos'),
    # bebidas
    (r'cerveza|\bbeer|lager|\bipa\b|radler|clara\b', 'cerveza'), (r'\bvino\b|cava|sangria|tinto|rioja|ribera|vermut|champagne', 'vino'),
    (r'energy|energetica|monster|red ?bull|burn', 'energetica'), (r'\bte\b|infusion|manzanilla|poleo|rooibos|matcha|kombucha', 'infusion'),
    (r'zumo|nectar|jugo|smoothie|licuado', 'zumo'), (r'cafe|capsula|espresso|capuccino|latte|nescafe', 'cafe'),
    (r'refresco|\bcola\b|coca|pepsi|fanta|gaseosa|tonica|limonada|nestea|aquarius|sprite|7up|seven up|isotonica|bebida', 'lata'),
    (r'\bagua\b', 'agua'),
    # salsas y básicos
    (r'ketchup|salsa|tomate frito|barbacoa|mostaza|pesto|curry|soja salsa', 'ketchup'), (r'mayonesa|alioli|ali oli|alli oli', 'mayonesa'),
    (r'aceite', 'aceite'), (r'pasta|espagueti|spaghetti|macarron|tallarin|fideo|gnocchi|ravioli|tortellini|penne|fusilli|lasana', 'pasta'),
    (r'arroz', 'arroz'), (r'arepa', 'arepa'), (r'patacon', 'patacon'),
    (r'\bpan\b|baguette|chapata|hogaza|bollo|pan de|brioche|panecillo', 'pan'),
    (r'verdura|pisto|menestra|judias verdes|calabacin|berenjena|esparrago|alcachofa|guisante|pepino|calabaza|remolacha|col\b|repollo|acelga', 'verdura'),
    (r'tomate', 'tomate'), (r'\bpapas?\b|patata|potato|pomme', 'papa'), (r'azucar|edulcorante|stevia|sugar|sucre', 'dulce'),
    (r'arenque|jurel|palometa|pez espada|salema|volador|mujol|breca|lija|besugo|cabracho|sama|vieja|cherne|abadejo|caballa|bogavante|langosta|necora|centollo', 'pescado'),
    (r'\bpato|\boca\b|pichon|codorniz|perdiz|conejo|faisan', 'pollo-bandeja'), (r'liebre|ciervo|venado|jabali|cabrito|cabra|caballo', 'carne'),
    (r'\bchile|jalapeno|aji\b', 'pimiento'), (r'\bcoco\b|litchi|lichi|grosella|membrillo|chirimoya|guayaba|higo|datil|granada|caqui', 'fruta'),
    (r'menta|albahaca|perejil|cilantro|achicoria|hierbabuena|oregano', 'lechuga'), (r'\btrigo|cebada|centeno|almidon|salvado|germen', 'harina'),
    (r'vodka|\bron\b|ginebra|whisky|licor|brandy|tequila|orujo|anis', 'vino'), (r'chufa|horchata', 'leche-vegetal'), (r'trufa|niscalo', 'champinon'),
    (r'iogurt|yaourt|yogurt|yoghurt', 'yogur'), (r'cheese|fromage|formatge', 'queso'), (r'chicken|poulet|pollastre', 'pollo-bandeja'),
    (r'butter|beurre|mantega', 'mantequilla'), (r'xocolata|chocolat|\bchoco', 'chocolate'), (r'\bmilk|\blait\b|\bllet\b', 'leche'),
    (r'\bsauce|\bsalsa', 'ketchup'), (r'\briz\b|\brice\b|\barros\b', 'arroz'), (r'\bprotein', 'proteina'), (r'\bbread|\bpain\b', 'pan'),
    (r'\bdrink|boisson|beguda', 'lata'), (r'cookie|biscuit|galeta', 'galleta'), (r'\bcake|gateau', 'bizcocho'),
]
CATEGORIA = [
    (r'en:pizzas', 'pizza'), (r'en:sandwiches', 'sandwich'), (r'en:soups', 'sopa'), (r'en:hummus', 'hummus'),
    (r'en:plant-based-milk|en:plant-milks|en:vegetable-milks|en:non-dairy-milk', 'leche-vegetal'), (r'en:kefir', 'kefir'),
    (r'en:greek-style-yogurts|en:skyr|en:quark', 'yogur-griego'), (r'en:fruit-yogurts|en:flavoured-yogurts', 'yogur-fresa'),
    (r'en:yogurts|en:fermented-milk', 'yogur'), (r'en:fresh-cheeses|en:cream-cheeses|en:mozzarella', 'queso-fresco'), (r'en:grated-cheese', 'queso-rallado'),
    (r'en:cheeses', 'queso'), (r'en:butters|en:margarines', 'mantequilla'), (r'en:creams', 'nata'), (r'en:dairy-desserts|en:custards|en:puddings', 'natillas'),
    (r'en:milkshakes|en:chocolate-milks|en:cocoa-and-chocolate-powders', 'batido'), (r'en:milks', 'leche'), (r'en:eggs', 'huevo'),
    (r'en:sliced-breads|en:sandwich-breads', 'pan-molde'), (r'en:rusks|en:crispbreads|en:toasts|en:crackers', 'tostada'), (r'en:puffed-|en:rice-cakes', 'tortitas'),
    (r'en:croissants|en:viennoiseries', 'croissant'), (r'en:muffins|en:madeleines', 'magdalena'), (r'en:donuts', 'donut'),
    (r'en:cakes|en:pastries', 'bizcocho'), (r'en:biscuits|en:cookies', 'galleta'), (r'en:cereal-bars|en:protein-bars|en:snack-bars', 'barrita'),
    (r'en:oat-flakes|en:porridge|en:rolled-oats', 'avena'), (r'en:breakfast-cereals|en:mueslis', 'cereales'), (r'en:breads', 'pan'),
    (r'en:hams', 'jamon'), (r'en:chorizos|en:dry-sausages|en:salamis', 'chorizo'), (r'en:sausages', 'salchicha'),
    (r'en:prepared-meats|en:cold-cuts|en:turkey', 'pavo-lonchas'), (r'en:canned-fishes|en:tunas|en:sardines|en:mackerels', 'atun-lata'),
    (r'en:salmons', 'salmon'), (r'en:shrimps|en:prawns', 'gambas'), (r'en:mussels|en:clams|en:molluscs', 'mejillones'), (r'en:surimi', 'surimi'),
    (r'en:burgers', 'hamburguesa'), (r'en:meatballs', 'albondigas'), (r'en:tofu|en:meat-analogues|en:meat-alternatives', 'tofu'),
    (r'en:protein-powders|en:whey|en:bodybuilding-supplements|en:dietary-supplements', 'proteina'),
    (r'en:poultr|en:chickens', 'pollo-bandeja'), (r'en:fishes|en:seafood', 'pescado'), (r'en:meats', 'carne'),
    (r'en:salads|en:lettuces|en:leaf-vegetables', 'lechuga'), (r'en:mushrooms', 'champinon'), (r'en:olives', 'aceitunas'),
    (r'en:chickpeas', 'garbanzos'), (r'en:legumes|en:pulses|en:beans', 'legumbres'), (r'en:sweet-corn|en:corn', 'maiz'),
    (r'en:gazpachos', 'gazpacho'), (r'en:prepared-vegetables|en:vegetables', 'verdura'), (r'en:berries|en:strawberries', 'fresa'), (r'en:fruits', 'fruta'),
    (r'en:cocoa-and-hazelnut|en:hazelnut-spreads|en:chocolate-spreads', 'crema-cacao'), (r'en:turrones|en:nougats|en:marzipan', 'turron'),
    (r'en:jams|en:marmalades|en:fruit-preserves|en:compotes', 'mermelada'), (r'en:honeys|en:syrups', 'miel'),
    (r'en:ice-creams|en:frozen-desserts', 'helado'), (r'en:candies|en:confectioneries|en:gummies', 'gominolas'), (r'en:tortilla-chips', 'nachos'),
    (r'en:popcorn', 'palomitas'), (r'en:chips|en:crisps|en:salty-snacks|en:appetizers', 'papa-bolsa'), (r'en:chocolates|en:cocoa', 'chocolate'),
    (r'en:nuts|en:seeds|en:dried-fruits', 'frutos-secos'), (r'en:beers', 'cerveza'), (r'en:wines|en:sparkling-wines|en:ciders', 'vino'),
    (r'en:energy-drinks', 'energetica'), (r'en:teas|en:herbal-teas|en:infusions', 'infusion'), (r'en:fruit-juices|en:juices|en:nectars|en:smoothies', 'zumo'),
    (r'en:coffees', 'cafe'), (r'en:waters', 'agua'), (r'en:sodas|en:carbonated-drinks|en:soft-drinks|en:iced-teas|en:sweetened-beverages', 'lata'),
    (r'en:ketchup|en:sauces|en:tomato-sauces|en:mustards|en:condiments', 'ketchup'), (r'en:mayonnaises', 'mayonesa'),
    (r'en:olive-oils|en:vegetable-oils|en:oils|en:fats', 'aceite'), (r'en:pastas|en:noodles', 'pasta'), (r'en:rices', 'arroz'),
    (r'en:sugars|en:sweeteners', 'dulce'), (r'en:sweet-snacks|en:desserts', 'dulce'), (r'en:meals|en:prepared-dishes|en:dishes', 'cuenco'),
    (r'en:beverages', 'lata'),
]
_N = [(re.compile(p), k) for p, k in NOMBRE]
_C = [(re.compile(p), k) for p, k in CATEGORIA]

def dibujo_de(nombre, categorias=''):
    x = norm(nombre)
    for p, k in _N:
        if p.search(x): return k
    for p, k in _C:
        if p.search(categorias or ''): return k
    return ''
