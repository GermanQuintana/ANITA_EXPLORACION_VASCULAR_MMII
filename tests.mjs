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
assert.deepEqual(single('la vena safena menores incompetente'), {
  id: 's',
  l: 'D',
  patch: { val: 'Incompetente' },
});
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
assert.deepEqual(
  single('Se observa una vena femoral común derecha que se encuentra permeable y competente.').patch,
  { val: 'Competente', flow: 'Permeable' },
);
assert.deepEqual(
  single(
    'La safena mayor en el muslo izquierdo es incompetente con un diámetro de seis milímetros y un reflujo de 1,8 segundos',
  ),
  {
    id: 'm',
    l: 'I',
    patch: { val: 'Incompetente', mm: '6', sec: '1.8' },
  },
);
for (const s of [
  'En el miembro inferior derecho la vena femoral común es competente, la safena magna a nivel del muslo es incompetente, y se observa trombosis en la vena poplítea',
  eng(
    'The right common femoral vein is competent, great saphenous in the thigh is incompetent and there is thrombosis of the popliteal vein',
  ),
]) {
  const x = parse(s, 'I');
  assert.deepEqual(x.pending, []);
  assert.deepEqual(x.edits, [
    { id: 'fc', l: 'D', patch: { val: 'Competente' } },
    { id: 'm', l: 'D', patch: { val: 'Incompetente' } },
    { id: 'po', l: 'D', patch: { throm: 'Presente' } },
  ]);
}
assert.deepEqual(
  parse(
    'Safena magna en muslo incompetente y en la rodilla competente y en la pierna incompetente',
    'I',
  ).edits.map((e) => e.id),
  ['m', 'k', 'l'],
);
assert.deepEqual(single('En la rodilla competente', 'm'), { id: 'k', l: 'D', patch: { val: 'Competente' } });
assert.deepEqual(
  parse('Derecha femoral común competente e izquierda femoral común incompetente', 'D').edits.map((e) => e.l),
  ['D', 'I'],
);
assert.equal(parse('Safena magna derecha de seis milímetros', 'I').needsSegment, true);
assert.equal(parse('En la pierna derecha safena magna incompetente', 'I').needsSegment, true);
for (const s of ['sin', 'sin signos de', 'no hay', 'no se observa', 'no tiene', 'no presenta']) {
  assert.deepEqual(single('poplítea ' + s + ' trombosis').patch, { throm: 'Ausente' });
}
for (const s of ['no se observa', 'sin signos de', 'sospecha de']) {
  assert.deepEqual(
    parse('Derecha femoral común competente y ' + s + ' trombosis en la vena poplítea', 'I').edits,
    [
      { id: 'fc', l: 'D', patch: { val: 'Competente' } },
      { id: 'po', l: 'D', patch: { throm: s === 'sospecha de' ? 'Sospecha' : 'Ausente' } },
    ],
  );
}
for (const s of [
  'Se observa posible trombosis en poplítea',
  'No se puede descartar trombosis en la vena poplítea',
  'Safena magna en muslo y pierna incompetente',
  'Poplítea sin trombosis y con trombosis',
  'Poplítea, ¿competente?',
  eng('popliteal -2 mm'),
]) {
  assert.equal(parse(s, 'D').edits.length, 0, s);
}
for (const v of dict) {
  for (const [d, c] of [
    [{}, '#b2b9c3'],
    [{ mm: '4.5' }, '#b2b9c3'],
    [{ throm: 'Ausente' }, '#b2b9c3'],
    [{ throm: 'Sospecha' }, '#b2b9c3'],
    [{ val: 'Competente' }, '#155ee1'],
    [{ val: 'Incompetente' }, '#d52a3e'],
    [{ val: 'Competente', throm: 'Presente' }, '#874cc8'],
    [{ val: 'Incompetente', throm: 'Presente' }, '#874cc8'],
  ]) {
    const o = fresh();
    o.I[v.id] = d;
    const svg = drawing('I', o) + drawing('I', o, true);
    checkColor(svg, v.id, c);
    for (const g of svg.matchAll(new RegExp('<g data-v="' + v.id + '"[^>]*>.*?</g>', 'g'))) {
      if (g[0].includes('stroke="transparent"')) assert(g[0].includes('stroke="' + c + '"'), v.id);
      if (g[0].includes('r="4.3"')) assert(g[0].includes('fill="' + c + '"'), v.id);
    }
  }
}
console.log('OK · conversación, negación, tramos y prioridad de los cuatro colores en las dos vistas');
