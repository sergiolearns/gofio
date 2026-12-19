// v1.2 (tablero 55, G225) · «Cómo piensa Gofio»: la guía corta. El mismo texto sale en la app (Ajustes) y en la web
// (gofio.sergiolearns.com/guia/). Cada capítulo se lee en un minuto y dice de dónde sale, con su certeza (libro de reglas):
// verde, metaanálisis; azul, ensayo; amarilla, revisión; naranja, opinión de expertos; blanca, criterio de Gofio.

export const CERTEZA = {
  verde: 'Metaanálisis', azul: 'Ensayo', amarilla: 'Revisión', naranja: 'Opinión de expertos', blanca: 'Criterio de Gofio',
};

export const CAPITULOS = [
  {
    id: 'molienda', titulo: 'La molienda y los granos', sub: 'Las palabras de Gofio.',
    parrafos: [
      'Una <b>molienda</b> es un entreno. Cada <b>serie</b> hecha es un <b>grano</b>: lo que vas moliendo.',
      'Un grano cuenta entero para el músculo que trabaja el ejercicio y <b>medio</b> para los que solo ayudan. En el press de banca, un grano de pecho y medio de tríceps.',
      '<b>Arrimar</b> son las series ligeras de antes, para entrar en calor: no cuentan. <b>Tostar</b> es la movilidad del principio, si la quieres. Y tu <b>jeito</b> es tu forma de hacer las cosas, que Gofio aprende.',
    ],
    fuentes: [
      { cert: 'verde', texto: 'Contar medio para los músculos que ayudan es lo que mejor predijo el crecimiento en 67 estudios.', cita: 'Pelland y cols., 2026, Sports Medicine', url: 'https://doi.org/10.1007/s40279-025-02344-w' },
    ],
  },
  {
    id: 'hoy', titulo: 'Qué toca hoy', sub: '7 días que ruedan, tus días y «a tu medida».',
    parrafos: [
      'Gofio mira lo que hiciste en los <b>últimos 7 días</b>, no de lunes a domingo. Si un día no vas, lo recalcula para el siguiente: no hay «último día».',
      'Toca el día de tu rutina que <b>no has hecho</b> en esos 7 días y que más te falta. Si lo que te falta aún se recupera, te arma uno <b>a tu medida</b> con lo que está fresco, y lo llama por lo que lleva: brazo, torso, pierna…',
      'Si ya fuiste los días que dijiste que puedes, toca descansar. Con 3 días o menos, mejor repartidos: uno sí y uno no. Y lo que hiciste hace nada se cambia por otro que trabaja lo mismo, para variar.',
      'Si en esos 7 días <b>te quedó algo sin hacer</b> y está fresco, Gofio te lo propone arriba, con lo que alarga el día: lo sumas o no, tú decides.',
      'Los minutos salen de <b>tu ritmo</b>: lo que tardas por serie en tus últimas moliendas, con la serie, el descanso y los paseos. Si un día de tu rutina no cabe en tu tiempo, Gofio te propone recortarlo.',
    ],
    fuentes: [
      { cert: 'verde', texto: 'Lo que hace crecer es el total de series de la semana, con rendimientos decrecientes.', cita: 'Pelland y cols., 2026, Sports Medicine', url: 'https://doi.org/10.1007/s40279-025-02344-w' },
      { cert: 'blanca', texto: 'Los 7 días que ruedan, el reparto, cuándo arma uno a tu medida, cuánto te propone de lo que te quedó y el margen de tu tiempo son decisiones de Gofio.' },
    ],
  },
  {
    id: 'cuanto', titulo: 'Cuánto entrenar', sub: 'De 10 a 20 series por músculo a la semana.',
    parrafos: [
      'Lo bueno está entre <b>10 y 20 series</b> por músculo a la semana. Más de 20 suma poco y cansa mucho.',
      'En un mismo día, a partir de unas <b>11 series</b> de un músculo ya no se nota beneficio: mejor llevarlas a otro día. Por eso Gofio reparte.',
      'Los músculos pequeños (antebrazo, trapecio, lumbares, tibial, aductores) trabajan ya con todo lo demás: les basta con <b>4</b>.',
    ],
    fuentes: [
      { cert: 'verde', texto: 'Más series, más músculo, cada vez con menos ganancia por serie.', cita: 'Pelland y cols., 2026, Sports Medicine', url: 'https://doi.org/10.1007/s40279-025-02344-w' },
      { cert: 'amarilla', texto: 'Hacia las 11 series por sesión deja de verse beneficio añadido (aún es un preprint).', cita: 'Remmert y cols., 2025, SportRxiv', url: 'https://doi.org/10.51224/SRXIV.537' },
      { cert: 'blanca', texto: 'El 4 de los músculos pequeños: no hay estudios que digan cuántas necesitan.' },
    ],
  },
  {
    id: 'peso', titulo: 'El peso de cada serie', sub: 'Dejar 1 o 2 en reserva, y cuándo sube.',
    parrafos: [
      'Para crecer valen de <b>5 a 30 repeticiones</b> si acabas cerca del fallo. Para la fuerza máxima, mejor pesado.',
      '<b>Dejar 1 o 2 en reserva</b> es parar cuando aún podrías hacer 1 o 2 más. En los ejercicios pequeños, 0 o 1. No hace falta llegar al fallo.',
      'Cuando llegas al tope de repeticiones en todas las series, <b>sube el peso</b> y vuelves abajo del rango. Si no, una repetición más. Y si una serie sale peor, la siguiente se ajusta con lo que acabas de hacer.',
      'Si eliges <b>ir al fallo</b> en una serie, hay dos formas que valen igual: con el mismo peso, <b>más repes</b> (las que ibas a dejar en reserva), o con <b>más peso</b> y las repes que tocaban (o algunas menos). Si al fallo llegas al tope del rango, cuenta para subir; si no llegas ni al mínimo, el peso pesa y baja.',
    ],
    fuentes: [
      { cert: 'verde', texto: 'Acabar más cerca del fallo ayuda al músculo; a la fuerza le importa más el peso.', cita: 'Robinson y cols., 2024, Sports Medicine', url: 'https://doi.org/10.1007/s40279-024-02069-2' },
      { cert: 'verde', texto: 'Con cargas ligeras o pesadas, músculo parecido; más fuerza con pesadas.', cita: 'Schoenfeld y cols., 2017, J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0000000000002200' },
      { cert: 'azul', texto: 'Subir peso o subir repeticiones dio resultados parecidos.', cita: 'Plotkin y cols., 2022, PeerJ', url: 'https://doi.org/10.7717/peerj.14142' },
    ],
  },
  {
    id: 'descansar', titulo: 'Descansar, arrimar y variar', sub: 'Lo que se recupera y por qué cambia algo.',
    parrafos: [
      'Un músculo trabajado fuerte necesita unos días. Mientras se recupera, Gofio no lo pone de principal: <b>el músculo crece mientras descansas</b>.',
      'Se <b>arrima</b> antes del primer ejercicio de cada músculo, nunca más de 3 series ligeras. Si el músculo ya viene caliente de otro ejercicio, no hace falta.',
      'Cambiar algún ejercicio de vez en cuando ayuda; cambiarlo todo a menudo, no. Por eso Gofio solo cambia los pequeños, por otro que trabaje lo mismo, y siempre lo decides tú.',
      'Si cambias tú uno por otro <b>de otro movimiento</b> (el remo por un jalón), el nuevo trae sus repeticiones, no las del que quitaste. Y si con eso hoy repites un movimiento (jalón y dominadas), Gofio cambia el que repite por uno del que quitaste, y te deja deshacerlo.',
    ],
    fuentes: [
      { cert: 'amarilla', texto: 'Variar con orden puede ayudar; rotar sin control muchos ejercicios puede restar.', cita: 'Kassiano y cols., 2022, J Strength Cond Res', url: 'https://doi.org/10.1519/JSC.0000000000004258' },
      { cert: 'naranja', texto: 'Con 3 o más series de calentamiento bajó el rendimiento (estudio pequeño).', cita: 'estudio con 8 personas', url: 'https://koreascience.kr/article/JAKO202125659033588.pdf' },
      { cert: 'blanca', texto: 'Arrimar solo con el músculo frío (2 series hoy) es criterio de Gofio.' },
    ],
  },
  {
    id: 'comida', titulo: 'Comida, peso y pasos', sub: 'Tu gasto de verdad, sin IMC.',
    parrafos: [
      'La <b>proteína</b> es lo que más importa: de 1,6 a 2,2 g por kilo de peso al día. Gofio te dice cuánta te falta hoy.',
      'Tu peso de un día es ruido. Gofio enseña tu <b>peso de verdad</b>, la tendencia de tus pesajes, y con lo que comes calcula lo que <b>gastas de verdad</b>. Hacen falta un par de semanas de datos.',
      'Los <b>pasos</b>: casi todo el beneficio llega hacia 7.000-8.000. Tu objetivo sube 1.000 cada semana que llegas, hasta 10.000, y nunca baja por una semana floja.',
    ],
    fuentes: [
      { cert: 'verde', texto: 'Por encima de ~1,6 g/kg la proteína ya no añadió más músculo.', cita: 'Morton y cols., 2018, Br J Sports Med', url: 'https://doi.org/10.1136/bjsports-2017-097608' },
      { cert: 'azul', texto: 'El gasto se puede calcular con tu peso y lo que comes, con pesajes frecuentes.', cita: 'Hall y Chow, 2011, Am J Clin Nutr', url: 'https://doi.org/10.3945/ajcn.111.014399' },
      { cert: 'verde', texto: 'El beneficio de caminar llega casi entero hacia 5.000-7.000 pasos.', cita: 'Ding y cols., 2025, Lancet Public Health', url: 'https://doi.org/10.1016/S2468-2667(25)00164-1' },
    ],
  },
  {
    id: 'numeros', titulo: 'De dónde salen los números', sub: 'Cada fuente, y cuánto fiarse.',
    parrafos: [
      'Cada número de Gofio sale de una regla con su fuente. Cada fuente lleva un punto de color: cuanto más arriba, más sólida.',
      'Cuando no hay estudios, se dice: es <b>criterio de Gofio</b>, una decisión de diseño razonada, no ciencia.',
      'Nada de IMC: no distingue músculo de grasa. Y Gofio es una app de bienestar, no médica: si notas dolor en el pecho, mareo fuerte o dolor en una articulación, para y consulta.',
    ],
    fuentes: [
      { cert: 'verde', texto: 'Metaanálisis: junta muchos estudios. Lo más sólido.' },
      { cert: 'azul', texto: 'Ensayo: un experimento con personas.' },
      { cert: 'amarilla', texto: 'Revisión: un resumen de lo que se sabe.' },
      { cert: 'naranja', texto: 'Opinión de expertos o estudios pequeños.' },
      { cert: 'blanca', texto: 'Criterio de Gofio: sin estudio propio.' },
    ],
  },
];

export const capitulo = (id) => CAPITULOS.find((c) => c.id === id) ?? null;
