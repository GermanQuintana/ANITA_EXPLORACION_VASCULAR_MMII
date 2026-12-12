import fs from 'node:fs';
import { strict as assert } from 'node:assert';
const js = ['model', 'lang', 'map'].map((n) => fs.readFileSync('src/' + n + '.js', 'utf8')).join('\n');
const {
  parse,
  translateSpeech: eng,
  dict,
  fresh,
  alerts,
  byId,
  details,
  summary,
  drawing,
} = Function(js + ';return {parse,translateSpeech,dict,fresh,alerts,byId,details,summary,drawing}')();
const single = (text, focus = null) => {
  const a = parse(text, 'D', focus);
  assert.deepEqual(a.pending, [], text);
  assert.equal(a.edits.length, 1, text);
  return a.edits[0];
};
const spanish = [
  'femoral común',
  'unión safenofemoral',
  'válvula terminal de la safena magna',
  'válvula preterminal de la safena magna',
  'epigástrica superficial',
  'pudenda externa superficial',
  'circunfleja ilíaca superficial',
  'femoral',
  'femoral profunda',
  'safena magna en el muslo',
  'safena anterior',
  'safena accesoria posterior',
  'vena de Giacomini',
  'poplítea',
  'unión safenopoplítea',
  'terminal de la safena menor',
  'preterminal de la safena menor',
  'extensión craneal de la menor',
  'safena magna en la rodilla',
  'gemelares mediales',
  'gemelares laterales',
  'safena magna en la pierna',
  'safena menor',
  'tibiales anteriores',
  'tibiales posteriores',
  'peroneas',
  'sóleas',
  'perforantes',
];
const english = [
  'common femoral',
  'saphenofemoral junction',
  'terminal valve of the great saphenous',
  'preterminal valve of the great saphenous',
  'superficial epigastric',
  'superficial external pudendal',
  'superficial circumflex iliac',
  'femoral',
  'deep femoral',
  'great saphenous vein in the thigh',
  'anterior saphenous',
  'posterior accessory saphenous',
  'Giacomini vein',
  'popliteal',
  'saphenopopliteal junction',
  'terminal valve of the small saphenous',
  'preterminal valve of the small saphenous',
  'thigh extension of the small saphenous',
  'great saphenous at the knee',
  'medial gastrocnemius',
  'lateral gastrocnemius',
  'great saphenous vein in the calf',
  'small saphenous',
  'anterior tibial',
  'posterior tibial',
  'peroneal',
  'soleal',
  'perforators',
];
assert.equal(dict.length, 28);
const map = drawing('D', fresh()) + drawing('D', fresh(), true);
for (const [i, v] of dict.entries()) {
  assert.deepEqual(single('Izquierda ' + spanish[i] + ' competente'), {
    id: v.id,
    l: 'I',
    patch: { val: 'Competente' },
  });
  assert.deepEqual(single(eng('Right ' + english[i] + ' incompetent')), {
    id: v.id,
    l: 'D',
    patch: { val: 'Incompetente' },
  });
  assert(map.includes('data-v="' + v.id + '"'), v.id);
}
assert.equal(single('Safena accesoria anterior permeable').id, 'a');
assert.equal(single('Trombosis en venas gemelares mediales no compresibles').patch.throm, 'Presente');
assert.deepEqual(single('Femoral común permeable').patch, { flow: 'Permeable' });
assert.deepEqual(single('poplítea no compresible').patch, { comp: 'No compresible' });
assert.deepEqual(single('Poplítea sin reflujo').patch, { reflux: 'Ausente' });
for (const q of [
  'sin signos de trombosis',
  'sin trombosis',
  'ausencia de trombosis',
  'sin evidencia de trombosis',
  'no hay trombosis',
  'negativa para TVP',
])
  assert.deepEqual(single('poplítea ' + q).patch, { throm: 'Ausente' });
assert.equal(single(eng('left popliteal vein with no evidence of thrombosis')).patch.throm, 'Ausente');
assert.equal(
  single('Safena magna en muslo de seis coma cuatro milímetros con reflujo de uno coma ocho segundos').patch
    .sec,
  '1.8',
);
assert.equal(single('USF 1500 ms').patch.sec, '1.5');
assert.equal(single('VFC 0,82 centímetros').patch.mm, '8.2');
assert.equal(single('USF incompetente con Valsalva').patch.test, 'Valsalva');
assert.equal(single('reflujo de 0,6 s', 's').patch.sec, '0.6');
assert.equal(
  single(eng('Incompetent small saphenous vein with reflux of one point six seconds')).patch.sec,
  '1.6',
);
assert.equal(parse('USP incompetente, válvula preterminal competente', 'D').edits[1].id, 'ps');
assert.equal(
  parse(
    'Unión safenofemoral incompetente con válvula terminal incompetente, reflujo de 1.8 s con Valsalva y safena magna en muslo de 6.4 mm con reflujo de 2.1 s.',
    'D',
  ).edits.length,
  3,
);
assert.equal(
  parse(
    'Sistema venoso profundo permeable y compresible: femoral común, femoral, femoral profunda y poplítea competentes.',
    'D',
  ).edits.length,
  4,
);
assert.deepEqual(
  parse('Derecha poplítea competente izquierda poplítea incompetente', 'D').edits.map((k) => [
    k.l,
    k.patch.val,
  ]),
  [
    ['D', 'Competente'],
    ['I', 'Incompetente'],
  ],
);
assert.deepEqual(
  parse('Ambas piernas. Tibiales posteriores compresibles.', 'I').edits.map((k) => k.l),
  ['D', 'I'],
);
for (const raw of [
  'Válvula terminal incompetente',
  'Safena magna incompetente',
  'descartar trombosis poplítea',
  'poplítea no competente',
  'poplítea sin reflujo significativo',
  'poplítea de -2 mm',
  'femoral no se descarta trombosis',
  'femoral posiblemente incompetente',
  'poplítea competente con varices',
  'femoral competente e incompetente',
  'perforante de 6 mm a 5 cm del maléolo',
  'poplítea derecha competente izquierda incompetente',
  'safena menor 4,3',
  'arteria femoral permeable',
  'poplítea con reflujo de 2 y 3 segundos',
]) {
  const a = parse(raw, 'D');
  assert.equal(a.edits.length, 0, raw);
  assert(a.pending.length, raw);
}
assert.equal(alerts(byId.f, { sec: 1 }).length, 0);
assert.equal(alerts(byId.fp, { sec: 0.6 }).length, 1);
assert.equal(alerts(byId.ta, { sec: 0.5 }).length, 0);
assert.equal(details({}), 'Sin valorar');
assert.deepEqual(summary(fresh(), 'D'), {});
console.log(
  'OK · ES + EN · ' + dict.length + ' vasos por lado, mapa, medidas, negaciones, lateralidad y cautelas',
);
const mapExample = fresh();
const phrase =
  'Safena magna derecha en muslo, incompetente, de seis milímetros, con reflujo de uno coma ocho segundos.';
const edit = single(phrase);
assert.equal(edit.id, 'm');
mapExample.D.m = edit.patch;
mapExample.D.l = { val: 'Competente', mm: '4.5', sec: '0' };
mapExample.D.tm = { val: 'Incompetente', sec: '1.2' };
const diagram = drawing('D', mapExample);
function checkColor(svg, id, expected) {
  const g = svg.match(new RegExp('<g data-v="' + id + '"[^>]*>.*?</g>'));
  assert.ok(g && g[0].includes('stroke="' + expected + '"'), id + ' ' + expected);
}
checkColor(diagram, 'm', '#d52a3e');
checkColor(diagram, 'l', '#155ee1');
checkColor(diagram, 'k', '#b2b9c3');
checkColor(drawing('I', mapExample), 'm', '#b2b9c3');
assert(diagram.includes('Ø 6 mm · 1,8 s'));
assert(diagram.includes('Ø 4,5 mm · 0 s'));
assert(drawing('D', mapExample, true).includes('1,2 s'));
for (const v of dict) mapExample.I[v.id] = { mm: '4.5', sec: '1.3' };
const combined = drawing('I', mapExample) + drawing('I', mapExample, true);
for (const v of dict) assert(combined.includes('data-measure="' + v.id + '"'), v.id);
console.log('OK · colores y anotaciones de las 28 estructuras');
