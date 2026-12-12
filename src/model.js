'use strict';
const regions = ['Ingle', 'Muslo', 'Hueco poplíteo', 'Pierna'];
const sides = { D: 'Derecha', I: 'Izquierda', B: 'Bilateral' };
const limb = (l) => (l === 'D' ? 'MID' : 'MII');
const both = ['D', 'I'];
const legs = (l) => (l === 'B' ? both : [l]);
const today = () => {
  let t = new Date();
  return new Date(+t - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const fresh = () => ({
  info: {
    date: today(),
    name: '',
    record: '',
    birth: '',
    doctor: '',
    reason: '',
    position: '',
    unit: 'Unidad de Cirugía Vascular',
  },
  D: {},
  I: {},
  notes: '',
  conclusion: '',
  strokes: { D: [], I: [] },
  demo: false,
});
// A measurement counts as a recorded finding, but says nothing about competence.
const pendingColor = '#b2b9c3';
const palette = {
  empty: pendingColor,
  good: '#155ee1',
  bad: '#d52a3e',
  clot: '#874cc8',
  other: pendingColor,
};
const legend = {
  empty: 'Pendiente de valoración',
  good: 'Competente',
  bad: 'Incompetente',
  clot: 'Trombosis',
};
const dict = [
  ['fc', 0, 'Femoral común', 'D', 1, 'femoral comun|vfc'],
  [
    'sf',
    0,
    'Unión safenofemoral',
    'S',
    0,
    'union safeno ?femoral|cayado (?:de la )?safena (?:magna|interna|mayor)|safeno ?femoral|usf|cayado inguinal',
  ],
  [
    'tm',
    0,
    'Válvula terminal · magna',
    'S',
    0,
    '(?:valvula )?terminal(?: (?:de la )?(?:safena )?(?:magna|mayor|interna|vsm))?',
  ],
  [
    'pm',
    0,
    'Válvula preterminal · magna',
    'S',
    0,
    '(?:valvula )?pre ?terminal(?: (?:de la )?(?:safena )?(?:magna|mayor|interna|vsm))?',
  ],
  ['ep', 0, 'Epigástrica superficial', 'S', 0, 'epigastrica(?: superficial)?'],
  ['pu', 0, 'Pudenda externa superficial', 'S', 0, 'pudenda(?: externa)?(?: superficial)?'],
  ['ci', 0, 'Circunfleja ilíaca superficial', 'S', 0, 'circunfleja(?: iliaca)?(?: superficial)?'],
  ['f', 1, 'Femoral', 'D', 1, 'femoral(?: superficial)?|vf'],
  ['fp', 1, 'Femoral profunda', 'D', 0.5, 'femoral profunda|profunda (?:del )?muslo|vfp'],
  [
    'm',
    1,
    'Safena magna · muslo',
    'S',
    0.5,
    '(?:safena (?:magna|interna|mayor)|vsm)(?: (?:en (?:el )?|de |del )?(?:muslo|femoral))?',
  ],
  [
    'a',
    1,
    'Safena anterior',
    'S',
    0.5,
    'safena (?:magna )?(?:accesoria )?anterior|accesoria anterior|vsaa|saa|vsa',
  ],
  [
    'ap',
    1,
    'Safena accesoria posterior',
    'S',
    0.5,
    'safena (?:magna )?(?:accesoria )?posterior|accesoria posterior|vsap',
  ],
  ['g', 1, 'Vena de Giacomini', 'S', 0, 'giacomini|yacomini|giacominy|yacominy|jacomini'],
  ['po', 2, 'Poplítea', 'D', 1, 'poplitea|popliteo|vp'],
  [
    'sp',
    2,
    'Unión safenopoplítea',
    'S',
    0,
    '(?:union )?safeno ?poplitea|cayado (?:de la )?safena (?:menor|externa|pequena)|usp',
  ],
  [
    'ts',
    2,
    'Válvula terminal · menor',
    'S',
    0,
    '(?:valvula )?terminal (?:de la )?(?:safena )?(?:menor|externa|pequena|vsp)',
  ],
  [
    'ps',
    2,
    'Válvula preterminal · menor',
    'S',
    0,
    '(?:valvula )?pre ?terminal (?:de la )?(?:safena )?(?:menor|externa|pequena|vsp)',
  ],
  [
    'ex',
    2,
    'Extensión craneal de la menor',
    'S',
    0,
    'extension (?:craneal|del muslo|de muslo)(?: de la (?:safena )?menor)?',
  ],
  [
    'k',
    2,
    'Safena magna · rodilla',
    'S',
    0.5,
    '(?:safena (?:magna|interna|mayor)|vsm) (?:a nivel de la |en (?:la )?|de (?:la )?)?rodilla',
  ],
  [
    'gm',
    2,
    'Gemelares mediales',
    'D',
    0,
    '(?:gemelar(?:es)?|gastrocnemi[oa]s?) (?:medial(?:es)?|intern[oa]s?)',
  ],
  [
    'gl',
    2,
    'Gemelares laterales',
    'D',
    0,
    '(?:gemelar(?:es)?|gastrocnemi[oa]s?) (?:lateral(?:es)?|extern[oa]s?)',
  ],
  [
    'l',
    3,
    'Safena magna · pierna',
    'S',
    0.5,
    '(?:safena (?:magna|interna|mayor)|vsm) (?:en (?:la )?|de (?:la )?)?(?:pierna|pantorrilla|infragenicular|distal de la pierna)',
  ],
  ['s', 3, 'Safena menor', 'S', 0.5, 'safena (?:menor|externa|pequena)|vsp|vsmenor'],
  ['ta', 3, 'Tibiales anteriores', 'D', 0.5, 'tibial(?:es)? anterior(?:es)?|vta'],
  ['tp', 3, 'Tibiales posteriores', 'D', 0.5, 'tibial(?:es)? posterior(?:es)?|vtp'],
  ['pe', 3, 'Peroneas (fibulares)', 'D', 0, 'perone[oa]s?|fibular(?:es)?'],
  ['so', 3, 'Sóleas', 'D', 0, 'sole[oa]s?|soleales?'],
  ['p', 3, 'Perforantes', 'P', 0.5, 'perforantes?'],
].map(([id, r, name, sys, threshold, re]) => ({
  id,
  r,
  name,
  sys,
  threshold,
  re: new RegExp('\\b(?:' + re + ')\\b', 'g'),
}));
const byId = Object.fromEntries(dict.map((d) => [d.id, d]));
const systems = { D: 'Profundo', S: 'Superficial', P: 'Perforante' };
const fields = {
  val: ['Competencia', 'Competente', 'Incompetente', 'No valorable'],
  flow: ['Permeabilidad', 'Permeable', 'Ocluida', 'Parcialmente permeable'],
  comp: ['Compresibilidad', 'Compresible', 'No compresible', 'Parcialmente compresible'],
  throm: ['Trombosis', 'Presente', 'Ausente', 'Sospecha', 'Cambios postrombóticos'],
  reflux: ['Flujo retrógrado', 'Presente', 'Ausente'],
  test: ['Maniobra', 'Valsalva', 'Compresión distal', 'Activación muscular', 'Espontáneo'],
  variant: ['Anatomía', 'Presente', 'Variante anatómica', 'Ausente', 'No visualizada', 'Tratada previamente'],
};
function state(d = {}) {
  if (d.throm === 'Presente') return 'clot';
  if (d.val === 'Incompetente') return 'bad';
  if (d.val === 'Competente') return 'good';
  return Object.values(d).some(Boolean) ? 'other' : 'empty';
}
const num = (n) => String(n ?? '').replace('.', t(',', '.'));
const measure = (n, u) => (n != null && n !== '' ? num(n) + ' ' + u : '');
function details(d = {}, full = true) {
  return (
    [
      d.val,
      full && measure(d.mm, 'mm'),
      full && measure(d.sec, 's'),
      d.flow,
      d.comp,
      d.throm &&
        (d.throm === 'Ausente'
          ? 'Sin trombosis'
          : d.throm === 'Presente'
            ? 'Trombosis'
            : d.throm === 'Sospecha'
              ? 'Sospecha de trombosis'
              : d.throm),
      d.reflux && (d.reflux === 'Presente' ? 'Con reflujo' : 'Sin reflujo'),
      d.test,
      d.variant,
    ]
      .filter(Boolean)
      .map(tr)
      .concat(full && d.note ? [d.note] : [])
      .join(' · ') || tr('Sin valorar')
  );
}
const filled = (obj, l) => dict.filter((v) => state(obj[l][v.id]) !== 'empty');
function alerts(v, d = {}) {
  let a = [];
  if (d.throm === 'Presente' || d.throm === 'Sospecha')
    a.push(d.throm === 'Presente' ? 'Trombosis consignada' : 'Sospecha de trombosis');
  if (v.threshold && Number(d.sec) > v.threshold)
    a.push(t('Tiempo superior a ', 'Time above ') + num(v.threshold) + ' s');
  if (d.comp === 'No compresible' && d.throm !== 'Presente') a.push('No compresible');
  if (
    (d.reflux === 'Ausente' && Number(d.sec) > 0) ||
    (d.throm === 'Presente' && d.comp === 'Compresible') ||
    (d.variant === 'Ausente' && (d.mm || d.val || d.flow))
  )
    a.push('Comprobar concordancia');
  return a.map(tr);
}
function summary(obj, l) {
  let lists = {};
  for (let [k, test] of [
    ['Incompetentes', (d) => d.val === 'Incompetente'],
    ['Trombosis', (d) => d.throm === 'Presente'],
    ['Sospecha de trombosis', (d) => d.throm === 'Sospecha'],
    ['Reflujo consignado', (d) => d.reflux === 'Presente' && !d.val],
    ['Competentes', (d) => d.val === 'Competente'],
  ]) {
    const a = dict.filter((v) => test(obj[l][v.id] || {})).map((v) => tr(v.name));
    if (a.length) lists[tr(k)] = a.join(', ');
  }
  return lists;
}
const normalize = (t) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
function numbers(t) {
  let units =
    'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve treinta'.split(
      ' ',
    );
  let n = Object.fromEntries(units.map((x, i) => [x, i]));
  Object.assign(n, {
    un: 1,
    una: 1,
    cuarenta: 40,
    cincuenta: 50,
    sesenta: 60,
    setenta: 70,
    ochenta: 80,
    noventa: 90,
    cien: 100,
    doscientos: 200,
    trescientos: 300,
    cuatrocientos: 400,
    quinientos: 500,
    seiscientos: 600,
    setecientos: 700,
    ochocientos: 800,
    novecientos: 900,
    mil: 1000,
  });
  return t
    .replace(/\b[a-z]+\b/g, (x) => (Object.hasOwn(n, x) ? String(n[x]) : x))
    .replace(/\b([3-9]0) y (\d)\b/g, (_, a, b) => +a + +b)
    .replace(/(\d)\s*(?:coma|punto|[.,])\s*(\d)(?: (\d)\b)?/g, (_, a, b, c) => a + '.' + b + (c || ''))
    .replace(/(\d+) (?:segundo[s]? )?y medio\b/g, '$1.5 segundos')
    .replace(/\bmedio segundo/g, '0.5 segundos');
}
const sideRE =
  /\b(?:derech[oa]s?|izquierd[oa]s?|ambas(?: piernas)?|ambos(?: lados| miembros)?|bilateral(?:es)?|mid|mii)\b/g;
function sideValue(x) {
  return /^(der|mid)/.test(x) ? 'D' : /^(izq|mii)/.test(x) ? 'I' : 'B';
}
function extract(t) {
  let patch = {},
    problem = false;
  t = t
    .replace(/\s+/g, ' ')
    .replace(
      /\b(?:sin (?:evidencia|signos|datos) de|ausencia de|libre de|no hay|no (?:tiene|presenta)|no se (?:observa|aprecia|evidencia|visualiza|ve)|negativ[ao] para|no) (trombosis|tvp|tvs|reflujo)\b/g,
      'sin $1',
    );
  if (
    /\b(?:sin reflujo (?:patologico|significativo)|no se descarta|no concluyente|no evidente|previa|descartad[ao]|negativ[ao]|descartamos|sugestiv[ao]|se descarta|probablemente|al parecer|nunca|ausencia|excepto|sin signos|dudoso|dudosa|reflujo negativo)\b|[<>?−]|-\s*\d/.test(
      t,
    )
  )
    problem = true;
  if (
    /\breflujo\b/.test(t) &&
    !/(?:sin reflujo|reflujo (?:ausente|patologico|significativo))/.test(t) &&
    !/\d/.test(t)
  )
    patch.reflux = 'Presente';
  if (
    /\b(?:no (?:es )?(?:in)?competente|dudosa?|probable|posible|parece|descartar|antecedente|quizas|no se (?:ve|observa|visualiza|aprecia)|sin datos|sin evidencia|no hay|ni |excepto|salvo|negativ[ao])\b/.test(
      t,
    )
  )
    problem = true;
  const set = (k, v) => {
    if (patch[k] && patch[k] !== v) problem = true;
    patch[k] = v;
  };
  if (/\b(?:incompetentes?|insuficientes?|insuficiencia|incompetencia)\b/.test(t)) set('val', 'Incompetente');
  if (/\b(?:competentes?|continentes?|suficientes?)\b/.test(t)) set('val', 'Competente');
  if (/no valorable/.test(t)) set('val', 'No valorable');
  if (/parcialmente permeable/.test(t)) set('flow', 'Parcialmente permeable');
  else if (/no permeable|ocluida|oclusion/.test(t)) set('flow', 'Ocluida');
  else if (/\bpermeables?\b/.test(t)) set('flow', 'Permeable');
  if (/parcialmente compresible|compresibilidad parcial/.test(t)) set('comp', 'Parcialmente compresible');
  else if (/(?:no |in)compresible|no se comprime/.test(t)) set('comp', 'No compresible');
  else if (/\bcompresibles?\b|se comprime/.test(t)) set('comp', 'Compresible');
  if (/post?rombotic|post ?trombotic/.test(t)) set('throm', 'Cambios postrombóticos');
  else if (
    /sin (?:signos de |evidencia de |datos de )?(?:trombo|trombosis|tvp|tvs)|trombosis ausente/.test(t)
  )
    set('throm', 'Ausente');
  else if (/sospecha de (?:trombosis|tvp|tvs)/.test(t)) set('throm', 'Sospecha');
  else if (/\b(?:trombosis|trombosad[oa]s?|tvp|tvs|trombo)\b/.test(t)) set('throm', 'Presente');
  if (/sin reflujo|ausencia de reflujo|reflujo ausente/.test(t)) set('reflux', 'Ausente');
  else if (/reflujo (?:patologico|significativo)/.test(t)) set('val', 'Incompetente');
  else if (/\b(?:con (?:1 )?reflujo|reflujo presente|presenta reflujo)\b/.test(t)) set('reflux', 'Presente');
  if (/valsal[vb]a/.test(t)) set('test', 'Valsalva');
  if (/(?:des)?compresion (?:y descompresion )?distal/.test(t)) set('test', 'Compresión distal');
  if (/activacion muscular/.test(t)) set('test', 'Activación muscular');
  if (/espontane[oa]/.test(t)) set('test', 'Espontáneo');
  if (/variante/.test(t)) set('variant', 'Variante anatómica');
  else if (/no visualizada/.test(t)) set('variant', 'No visualizada');
  else if (/\bpresente\b/.test(t) && !/(?:reflujo|trombosis) presente/.test(t)) set('variant', 'Presente');
  else if (/\bausente\b/.test(t) && !/(?:reflujo|trombosis) ausente/.test(t)) set('variant', 'Ausente');
  let rem = t.replace(
    /(-?\d+(?:\.\d+)?)\s*(milimetros?|mm|centimetros?|cm|milisegundos?|ms|segundos?|segs?|s)\b/g,
    (_, n, u) => {
      let diam = /^(mm|milim|cm|centim)/.test(u);
      let value = Number((+n * (/^(ms|milis)/.test(u) ? 0.001 : /^(cm|centim)/.test(u) ? 10 : 1)).toFixed(4));
      if (value < 0 || value > (diam ? 100 : 60) || (diam && !value)) problem = true;
      else set(diam ? 'mm' : 'sec', String(value));
      return ' ';
    },
  );
  if (/\d|\b(?:diametro|calibre|reflujo|tiempo)\b/.test(rem.replace(/\b1 (?=[a-z])/g, ''))) {
    if (
      /\d/.test(rem.replace(/\b1 (?=[a-z])/g, '')) ||
      (/diametro|calibre/.test(t) && !patch.mm) ||
      (/reflujo|tiempo/.test(t) &&
        !patch.reflux &&
        !patch.sec &&
        !/reflujo (?:patologico|significativo)/.test(t))
    )
      problem = true;
  }
  if (
    /\b(?:mayor de|menor de|mas de|menos de|unos|aproximadamente|proximal|distal(?!\s*$)|tercio|segmentari[oa]|parcial(?!mente)|agud[ao]|cronic[ao]|residual|recanalizad[ao])\b/.test(
      t.replace(/compresion distal|compresibilidad parcial/g, ''),
    )
  )
    problem = true;
  if (
    /\b(?:sin|no)\b/.test(
      t.replace(
        /sin reflujo|sin (?:signos de )?(?:trombosis|tvp|tvs)|no (?:compresible|se comprime|valorable|visualizada|permeable)/g,
        '',
      ),
    )
  )
    problem = true;
  // Preserve unfamiliar wording for review instead of silently discarding qualifiers.
  const rest = rem
    .replace(/\b1 (?=(?:diametro|reflujo|tiempo|calibre|variante|trombosis)\b)/g, '')
    .replace(
      /\b(?:se (?:observa|aprecia|visualiza|evidencia|ve|encuentra|muestra|objetiva|constata|identifica)n?|podemos (?:ver|observar|apreciar)|quiero (?:anotar|marcar)|me encuentro|estamos en|estamos viendo|como|tiene[n]?|tenemos|hay|existe|muestra[n]?|encontramos|veo|observo|presenta[n]?|marca|marcar|anota|anotar|registra|registrar|apunta|pon|poner|segmento|tramo|nivel|a la altura de|resultado|correccion|rectifica|diametro de|ademas|tambien)\b/g,
      '',
    )
    .replace(
      /\b(?:pasamos|ahora|vamos|seleccionar|cambiar?|miembros?|inferior(?:es)?|piernas?|lados?|venas?|del|las?|los?|el|se|un|una|es|son|esta|estan|de|por|para|a|al|en|y|e|con|sin|no|que|a nivel|nivel|mide|miden|presentan?|corregir|corrige|rectifico|observamos|vemos|valoramos|exploramos|muslo|rodilla|pantorrilla|sistema|venoso|profundo|superficial|sv[ps])\b/g,
      '',
    )
    .replace(
      /\b(?:incompetentes?|competentes?|insuficientes?|suficientes?|continentes?|incompetencia|insuficiencia|permeables?|ocluida|oclusion|parcialmente|incompresibles?|compresibles?|comprime|compresibilidad|parcial|trombosis|trombo|trombosad[oa]s?|tvp|tvs|sospecha|cambios|post?rombotic[oa]s?|postrombotic[oa]s?|reflujo|patologico|significativo|tiempo|duracion|segundos?|mediante|maniobra|valsal[vb]a|compresion|descompresion|distal|activacion|muscular|espontane[oa]|presente|ausente|visualizada|variante|anatomica|diametro|calibre|valorable|y|ms|mm)\b/g,
      '',
    )
    .replace(/[\s,:()]/g, '');
  if (rest) problem = true;
  if (
    (patch.reflux === 'Ausente' && Number(patch.sec) > 0) ||
    (patch.throm === 'Ausente' &&
      /\b(?:trombosis|tvp|tvs|trombo)\b/.test(
        t.replace(/sin (?:trombosis|tvp|tvs|trombo)|trombosis ausente/g, ''),
      ))
  )
    problem = true;
  return { patch, problem };
}
function parse(raw, active, previous) {
  let clean = numbers(
    normalize(raw)
      .replace(/[\t ]+/g, ' ')
      .replace(
        /\b(?:una|un) (?=(?:vena|miembro|segmento|safena|femoral|poplitea|trombosis|diametro|calibre|tiempo|reflujo)\b)/g,
        '',
      )
      .replace(/\b(?:in|im) competente(s?)\b/g, 'incompetente$1')
      // The Spanish speech engine can join "menor es" before a singular adjective.
      .replace(
        /\b(safena|zafena) (menor|mayor)es (?=(?:incompetente|competente|insuficiente|permeable|compresible)\b)/g,
        '$1 $2 es ',
      )
      .replace(/\b(?:safena|zafena) (?:magna|mayor|interna)\b/g, 'safena magna')
      .replace(/\b(?:safena|zafena) (?:menor|externa|pequena)\b/g, 'safena menor')
      .replace(/\b(?:safena|zafena) magna a nivel (?:del|de la) (muslo|rodilla|pierna)\b/g, 'safena magna $1')
      .replace(/\b(?:vena )?femoral,? comun\b/g, 'femoral comun')
      .replace(/\b(?:safeno|zafeno)[ -](femoral|poplitea)\b/g, 'safeno$1')
      .replace(/\bzafena\b/g, 'safena')
      .replace(/([a-z])[-–](?=[a-z])/g, '$1 ')
      .replace(/(\d)(mm|cm|ms|s)\b/g, '$1 $2')
      .replace(/\s+/g, ' '),
  ).replace(/\b(?:v f c|u s f|u s p|v s m|v f p|t v p)\b/g, (x) => x.replaceAll(' ', ''));
  let edits = [],
    pending = [],
    needsSegment = false,
    focus = previous;
  // Keep decimal separators intact. A side stated after a vessel applies to that vessel.
  let chunks = clean
    .split(/(?:[.;!\n](?!\d)|\bpunto(?: y (?:seguido|aparte))?\b|\bnueva linea\b)/)
    .map((x) => x.trim())
    .filter(Boolean);
  for (let chunk of chunks) {
    // The leg selected for the exam is different from the calf segment.
    chunk = chunk.replace(
      /\b(?:pierna|miembro inferior) (derech[ao]|izquierd[ao])(?=[,: ]+(?:la |vena |en |la vena )*(?:safena|vsm)\b)/g,
      '$1',
    );
    if (/\b(?:safena magna|vsm)\b/.test(chunk) || ['m', 'l', 'k'].includes(focus)) {
      chunk = chunk.replace(
        /(?:,\s*|\by\s+)(?:a nivel (?:de la|del) |en (?:la |el )?)(muslo|rodilla|pierna|pantorrilla)\b/g,
        (match, segment, pos) => {
          const before = chunk.slice(0, pos);
          if (
            !/\b(?:muslo|rodilla|pierna|pantorrilla)\b/.test(before) ||
            !/\b(?:incompetente|competente|permeable|insuficiente|mm|milimetros?|trombosis)\b/.test(before)
          )
            return match;
          return ', safena magna ' + segment;
        },
      );
      if (['m', 'k', 'l'].includes(focus) && !dict.some((v) => chunk.match(v.re))) {
        chunk = chunk.replace(
          /^(?:y )?(?:en (?:el |la )?|a nivel de la |a nivel del )?(muslo|rodilla|pierna|pantorrilla)\b(?! (?:derecha|izquierda))/,
          'safena magna $1',
        );
      }
    }
    // Apply a stated set of shared findings only to the explicitly enumerated vessels.
    const shared = chunk.match(/^sistema venoso profundo ([^:]+):\s*(.+)$/);
    if (
      shared &&
      /^(?:permeable|compresible|y| )+$/.test(shared[1]) &&
      /competentes$/.test(shared[2]) &&
      !/safena|incompetentes/.test(shared[2])
    )
      chunk = shared[2] + ' ' + shared[1];
    let matches = dict
      .flatMap((v) =>
        Array.from(chunk.matchAll(v.re), (m) => ({
          id: v.id,
          i: m.index,
          end: m.index + m[0].length,
          word: m[0],
        })),
      )
      .sort((a, b) => a.i - b.i || b.end - a.end);
    let list = [];
    for (let m of matches) if (!list.length || m.i >= list.at(-1).end) list.push(m);
    if (!list.length) {
      let s = [...chunk.matchAll(sideRE)].map((m) => sideValue(m[0]));
      if (s.length) {
        active = s.at(-1);
        focus = null;
      }
      let content = chunk
        .replace(sideRE, '')
        .replace(
          /\b(?:pasamos|ahora|cambiar?|pasar?|explorar|miembro|inferior|pierna|lado|al|a|la|el|vamos|en|de|del|y|seleccionar?)\b/g,
          '',
        )
        .replace(/[, :]/g, '');
      if (!content && s.length) continue;
      if (
        !focus ||
        !/^(?:(?:y|con|de|es|esta|se encuentra|mide|presenta|tiene|corregir|corrige|rectifico) )*(?:diametro|calibre|reflujo|tiempo|\d|incompetente|competente|insuficiente|permeable|compresible|no compresible|no hay|sin|trombosis|trombosada|con|valsalva|compresion distal)\b/.test(
          chunk,
        )
      ) {
        pending.push(chunk);
        focus = null;
        continue;
      }
      list = [{ id: focus, i: 0, end: 0, word: '' }];
    }
    let prefix = chunk.slice(0, list[0].i),
      group = [],
      context = focus;
    for (let j = 0; j < list.length; j++) {
      let m = list[j],
        end = list[j + 1]?.i ?? chunk.length,
        tail = chunk.slice(m.end, end);
      let nextPrefix = '';
      if (list[j + 1]) {
        // A preposed finding belongs to the next vessel. Keep any negation or
        // uncertainty attached to it, including in continuous dictation.
        const split =
          tail.match(
            /(?:,\s*|\b(?:y|e)\s+|\s+)(?=(?:(?:en|de|la|el|las|miembro|inferior|lado|pierna|vena|venas|pasamos|al|a|ahora)\s+)*(?:derech[oa]|izquierd[oa]|mid|mii|ambas|bilateral)\b\s*[:,]?\s*(?:(?:vena|venas|la|las|de|en)\s+)*$)/,
          ) ||
          tail.match(
            /(?:,\s*|\b(?:y|e)\s+)(?=(?:(?:se (?:observa|aprecia|evidencia)|hay|existe|vemos) )?(?:(?:no (?:se observa|se aprecia|hay)|sin|sin signos de|ausencia de|sospecha de|descartar|posible) )?(?:trombosis|tvp|tvs|insuficiencia|incompetencia|reflujo) (?:de|en) (?:(?:las?|venas?) )*$)/,
          );
        if (split && Object.keys(extract(tail.slice(0, split.index)).patch).length) {
          nextPrefix = tail.slice(split.index);
          tail = tail.slice(0, split.index);
        }
      }
      const info = prefix + ' ' + tail;
      let side = [...info.matchAll(sideRE)].map((x) => sideValue(x[0]));
      if (side.length) active = side.at(-1);
      let id = m.id;
      if (['tm', 'pm'].includes(id) && m.word && !/magna|mayor|interna|vsm/.test(m.word)) {
        if (['sp', 's', 'ts', 'ps'].includes(context)) id = id === 'tm' ? 'ts' : 'ps';
        else if (!['sf', 'm', 'tm', 'pm'].includes(context)) {
          pending.push(chunk);
          prefix = nextPrefix;
          continue;
        }
      }
      const segments = new Set(
        (m.word + ' ' + info)
          .match(/\b(?:muslo|rodilla|pierna|pantorrilla)\b/g)
          ?.map((s) => (s === 'pantorrilla' ? 'pierna' : s)),
      );
      if (id === 'm' && !/muslo|femoral/.test(m.word) && segments.size === 1) {
        if (segments.has('rodilla')) id = 'k';
        if (segments.has('pierna')) id = 'l';
      }
      let { patch, problem } = extract(info.replace(sideRE, ''));
      const nakedMagna =
        id === 'm' && m.word && !/muslo|femoral/.test(m.word) && !/(?:en el |del )?muslo/.test(info);
      if (
        new Set(side).size > 1 ||
        (['m', 'k', 'l'].includes(id) && segments.size > 1) ||
        /\b(?:sistema|todas|resto|bilaterales)\b/.test(info)
      )
        problem = true;
      if (nakedMagna) {
        needsSegment = !problem && chunks.length === 1 && list.length === 1;
        problem = true;
      }
      if (!problem && !Object.keys(patch).length && list.length === 1 && m.word) {
        focus = id;
        continue;
      }
      if (
        !problem &&
        Object.keys(patch).length === 0 &&
        list[j + 1] &&
        /^[ ,:y]*(?:(?:la|vena|venas|las|y|de|el)\s*)*$/.test(tail)
      ) {
        group.push({ id, l: active });
        context = id;
        prefix = nextPrefix;
        continue;
      }
      if (!Object.keys(patch).length || problem || (group.length && (patch.mm || patch.sec))) {
        pending.push(chunk);
        focus = null;
      } else {
        for (let e of [...group, { id, l: active }])
          for (let l of legs(e.l)) edits.push({ id: e.id, l, patch });
        focus = group.length ? null : id;
      }
      context = id;
      group = [];
      prefix = nextPrefix;
    }
  }
  return { edits, active, focus, needsSegment, pending: [...new Set(pending)] };
}
