const $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
const icon = (i) => icons[i] || '';
const btn = (a, txt, i = '', cls = 'btn', title = '') =>
  `<button type="button" class="${cls}" data-a="${a}" ${title ? 'title="' + esc(title) + '" aria-label="' + esc(title) + '"' : ''}>${icon(i)}${txt}</button>`;
const ib = (a, i, title, c = '') => btn(a, '', i, 'icon ' + c, title);
const dot = (c) => `<i class="dot" style="background:${c}"></i>`;
const native = window.webkit?.messageHandlers?.carto;
let mapLeg = 'D',
  reviewSnapshot = '';
const approved = () => !pending.length && !manual.trim() && reviewSnapshot === JSON.stringify(obj);
function setApproved(check) {
  if (!check) {
    reviewSnapshot = '';
    return;
  }
  if (pending.length || manual.trim() || partial) {
    toast(t('Revisa primero el dictado pendiente.', 'Review pending dictation first.'));
    return;
  }
  reviewSnapshot = JSON.stringify(obj);
}
function reviewToggle() {
  return (
    '<label class="reviewrow"><input type="checkbox" id="approved" ' +
    (approved() ? 'checked' : '') +
    '> ' +
    t('He revisado los hallazgos y la lateralidad', 'I have reviewed the findings and laterality') +
    '</label>'
  );
}

let obj = fresh(),
  active = 'D',
  focus = null,
  opens = [0],
  report = false,
  zoom = 1,
  unions = false,
  expanded = false,
  tool = 'select',
  toolbox = false,
  stack = [],
  redo = [],
  pending = [],
  log = [],
  manual = '',
  busy = false,
  stroke = null,
  tmr;
const logo =
  '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#2263ed"/><g stroke="white" stroke-width="2.7" stroke-linecap="round"><path d="M19 32c0-7 4-10 2-17l-2-7M21 19c0-6 7-5 8-10M19.5 26C18 19 11 22 10 14"/><path opacity=".6" d="M21 22c1-3 6-1 9-5M20 17c0-4-5-3-7-8"/></g></svg>';
function toast(s) {
  let el = $('#toast');
  el.textContent = s;
  el.classList.add('show');
  clearTimeout(tmr);
  tmr = setTimeout(() => el.classList.remove('show'), 3700);
}
function snapshot() {
  return JSON.stringify({ obj, active, focus, pending, log });
}
function remember() {
  stack.push(snapshot());
  if (stack.length > 60) stack.shift();
  redo = [];
}
function restore(from, to) {
  if (!from.length) return;
  to.push(snapshot());
  ({ obj, active, focus, pending, log } = JSON.parse(from.pop()));
  opens = [byId[focus]?.r || 0];
  render();
  toast(t('Cambios actualizados', 'Changes updated'));
}
function usedLegs(o = obj) {
  const used = both.filter((l) => filled(o, l).length || o.strokes[l].length);
  return active === 'B' || used.length === 2 ? both : used.length ? used : legs(active);
}
function dirty() {
  return !!(
    stack.length ||
    manual ||
    partial ||
    pending.length ||
    obj.demo ||
    obj.notes ||
    obj.conclusion ||
    both.some((l) => filled(obj, l).length || obj.strokes[l].length) ||
    obj.info.name ||
    obj.info.record
  );
}
function setSide(l) {
  active = l;
  focus = null;
  opens = [0];
  tool = 'select';
  render();
}
function wave() {
  let a = '';
  for (let i = 0; i < 69; i++) {
    const h =
      2 +
      Math.pow(Math.sin(i * 17.14), 4) *
        (9 + Math.pow(Math.sin(i * 0.32), 2) * 38) *
        Math.min(1, i / 9, (68 - i) / 9);
    a += `<line x1="${2 + i * 4.3}" x2="${2 + i * 4.3}" y1="${60 - h}" y2="${60 + h}" stroke-width="2.25" stroke-linecap="round" stroke="var(--wave)" opacity="${0.22 + 0.67 * Math.min(1, i / 21, (68 - i) / 21)}" style="animation-delay:-${(i % 7) * 0.17}s"/>`;
  }
  return '<svg aria-hidden="true" viewBox="0 0 296 120">' + a + '</svg>';
}
const cases = () => [
  t('Femoral común competente', 'Common femoral competent'),
  t('Safena menor incompetente, 3,5 mm', 'Small saphenous incompetent, 3.5 mm'),
  t('Poplítea sin reflujo', 'Popliteal without reflux'),
];
function render(keepEditor = false) {
  if (reviewSnapshot && !approved()) reviewSnapshot = '';
  let dark = document.documentElement.classList.contains('dark');
  document.documentElement.lang = t('es', 'en');
  document.title = 'CartoVena · ' + t('Eco-Doppler venoso', 'Venous duplex ultrasound');
  $('#top').innerHTML =
    `<div class="bar"><div class="brand">${logo}<span>Carto<b>Vena</b></span></div><nav>${btn('explore', t('Exploración', 'Exam'), 'scan-line', report ? '' : 'current')}${btn('report', t('Informe', 'Report'), 'file-text', report ? 'current' : '')}</nav><div class="tools">${ib('guide', 'circle-question-mark', t('Ayuda y comandos de voz', 'Help and voice commands'), 'help')}${btn('lang', t('ES', 'EN'), 'globe-2', 'lang', t('Cambiar a inglés', 'Switch to Spanish'))}${ib('theme', dark ? 'sun' : 'moon', dark ? t('Modo día', 'Day mode') : t('Modo noche', 'Night mode'))}<i class="vline"></i>${btn('new', '<span class="desktop">' + t('Nueva exploración', 'New exam') + '</span>', 'plus', 'btn', t('Nueva exploración', 'New exam'))}${btn('pdf', '<span><span class="pdftxt">' + t('Generar ', 'Generate ') + '</span>PDF</span>', 'file-down', 'btn primary')}${ib('more', 'more-horizontal', t('Más opciones', 'More options'))}</div></div>`;
  const p = obj.info;
  $('#patient').innerHTML =
    `<div class="pinfo row"><button data-a="patient"><span class="patientIcon">${icon('user-round')}</span><span class="name">${esc(p.name || p.record || t('Añadir paciente', 'Add patient'))}</span><span class="little">${icon('pencil')}</span></button><i class="vline"></i>${btn('patient', dateLabel(p.date, true), 'calendar-days', '')}<i class="vline"></i>${btn('patient', t('Eco-Doppler venoso · MMII', 'Lower limb venous duplex'), 'activity', 'studytype')}</div><div class="switch">${Object.keys(
      sides,
    )
      .map((l) =>
        btn(
          'side:' + l,
          tr(sides[l]) + (l === 'B' ? '' : ' <small>' + localLeg(l) + '</small>'),
          '',
          l === active ? 'active' : '',
        ),
      )
      .join('')}</div>`;
  $('#workspace').classList.toggle('reportmode', report);
  $('#map').hidden = $('#protocol').hidden = report;
  $('#report').hidden = !report;
  $('#bottom').innerHTML =
    `<div class="row"><span>${icon('shield-check')} &nbsp;${obj.demo ? t('Caso ficticio', 'Fictional example') : t('Sesión local', 'Local session')} · v1.2</span>${btn('demo', t('Cargar ejemplo', 'Load example'), '', 'link')}${btn('guide', t('Guía de voz', 'Voice guide'), '', 'link')}</div><div class="row">${['legal', 'privacy', 'cookies'].map((a, i) => btn(a, [t('Aviso legal', 'Legal notice'), t('Privacidad', 'Privacy'), 'Cookies'][i], '', '')).join('')}</div>`;
  if (keepEditor) renderFeedback();
  else renderVoice();
  if (report) renderReport();
  else {
    renderMap();
    renderProtocol();
  }
}
function renderVoice() {
  if ($('#approved')) $('#approved').checked = approved();
  const title = t('Dictado', 'Dictation'),
    status = running
      ? paused
        ? t('En pausa', 'Paused')
        : t('Escuchando', 'Listening')
      : t('En espera', 'Standby');
  const mic = running ? t('Detener dictado', 'Stop dictation') : t('Iniciar dictado', 'Start dictation');
  const area = $('#typed'),
    was = area && document.activeElement === area,
    pos = area?.selectionStart;
  $('#voice').innerHTML =
    `<div class="head"><h2>${icon('audio-lines')}${title}</h2><span class="status ${running && !paused ? 'on' : ''}"><i class="dot"></i>${status}</span></div>
 <div class="wave ${running && !paused ? 'live' : ''}">${wave()}${btn('mic', '', running ? 'square' : 'mic', 'mic', mic)}</div>
 <button id="listen" data-a="mic" class="btn primary">${icon(running ? 'square' : 'play')}${mic}<span class="rightkey">${t('Espacio', 'Space')}</span></button>
 <div class="trans"><div class="spread"><h3>${t('Transcripción', 'Transcript')}</h3><div class="row">${ib('undo', 'undo-2', t('Deshacer', 'Undo'))}${ib('redo', 'redo-2', t('Rehacer', 'Redo'))}${ib('clear', 'trash-2', t('Limpiar transcripción', 'Clear transcript'))}</div></div>
 <div class="transbox"><textarea id="typed" aria-label="${t('Transcripción o dictado escrito', 'Transcript or typed dictation')}" placeholder="${t('Dicta, escribe o pega los hallazgos. El mapa y el informe se actualizan al hacer una pausa.', 'Dictate, type or paste findings. The map and report update when you pause.')}">${esc(manual || historyText())}</textarea><div id="partial" aria-live="polite">${esc(partial)}</div>
 <div class="spread">${btn('freshText', t('Nuevo texto', 'New text'), 'pencil-line', 'muted')}${btn('apply', t('Aplicar', 'Apply'), 'arrow-up', 'btn', t('Aplicar ahora', 'Apply now')).replace('<button', '<button id="send"')}</div></div></div>
 <div id="feedback" aria-live="polite"></div>
 <div class="examples"><div class="spread"><h3>${t('Ejemplos de voz', 'Voice examples')}</h3>${btn('guide', t('Ver guía', 'View guide'), '', 'link')}</div>${cases()
   .map((c, i) => btn('example:' + i, '“' + c + '”', 'audio-lines', ''))
   .join('')}</div>`;
  renderFeedback();
  const next = $('#typed');
  if (was) {
    next.focus();
    next.setSelectionRange(pos, pos);
  } else next.scrollTop = next.scrollHeight;
}
function renderFeedback() {
  $('#voice [data-a="undo"]').disabled = !stack.length;
  $('#voice [data-a="redo"]').disabled = !redo.length;
  const last = log.at(-1);
  const count = last?.affected.length || 0;
  let caption = '';
  if (manual.trim()) caption = t('Texto en edición…', 'Editing text…');
  else if (count)
    caption =
      t('Mapa e informe actualizados', 'Map and report updated') +
      ' · ' +
      count +
      (count === 1 ? t(' vaso', ' vessel') : t(' vasos', ' vessels'));
  else if (last?.fieldsChanged) caption = t('Informe actualizado', 'Report updated');
  else if (last && focus && !pending.length)
    caption = tr(byId[focus].name) + ' · ' + t('Indica el hallazgo', 'State the finding');
  const latest =
    count && !manual.trim()
      ? last.affected
          .slice()
          .reverse()
          .map(({ l, id }) => {
            const d = obj[l][id];
            return btn(
              'edit:' + l + ':' + id,
              dot(palette[state(d)]) +
                '<span>' +
                localLeg(l) +
                ' · ' +
                tr(byId[id].name) +
                '<small>' +
                esc(details(d)) +
                '</small></span>' +
                icon('pencil'),
              '',
              'latest',
            );
          })
          .join('')
      : '';
  $('#feedback').innerHTML =
    (caption
      ? '<div class="applied">' + icon(manual.trim() ? 'pencil' : 'check-check') + esc(caption) + '</div>'
      : '') +
    (pending.length
      ? btn(
          'pending',
          segmentQuestion() || pending.length + ' ' + t('por revisar', 'to review'),
          'circle-alert',
          'warn',
        )
      : '') +
    (latest ? '<div class="latestList">' + latest + '</div>' : '');
}
function renderMap() {
  let l = active === 'B' ? mapLeg : active;
  $('#map').classList.toggle('expanded', expanded);
  $('#map').innerHTML =
    `<div class="head"><h2>${icon('layers-3')}${t('Mapa venoso', 'Venous map')}</h2><div class="row">${ib('junction', 'scan-eye', t('Detalle de uniones y válvulas', 'Junction and valve detail'), unions ? 'active' : '')}${ib('draw', 'pencil', t('Anotar mapa', 'Draw on map'), toolbox ? 'active' : '')}<i class="vline"></i>${ib('minus', 'zoom-out', t('Alejar', 'Zoom out'))}${ib('plus', 'zoom-in', t('Acercar', 'Zoom in'))}${ib('expand', expanded ? 'minimize-2' : 'maximize-2', t('Ampliar o reducir mapa', 'Toggle full screen'))}</div></div>
 ${
   toolbox
     ? `<div class="mapopts">${[
         ['select', 'mouse-pointer-2', t('Seleccionar', 'Select')],
         ['red', '', dot('#d73644') + t(' Variz', ' Varix')],
         ['blue', '', dot('#165ab2') + t(' Vena', ' Vein')],
         ['cross', 'x', t('Marca', 'Mark')],
       ]
         .map(([k, i, tx]) => btn('ink:' + k, tx, i, k === tool ? 'active' : ''))
         .join(
           '',
         )}${ib('undo', 'undo-2', t('Deshacer', 'Undo'))}${ib('erase', 'eraser', t('Borrar trazos', 'Clear marks'))}</div>`
     : ''
 }
 ${
   active === 'B' || unions
     ? '<div class="mapopts">' +
       (active === 'B'
         ? t('Ver mapa', 'View map') +
           ' ' +
           legs(active)
             .map((x) =>
               btn('showleg:' + x, tr(sides[x]) + ' · ' + localLeg(x), '', x === l ? 'btn soft' : 'btn'),
             )
             .join(' ')
         : '') +
       (unions
         ? btn('junction', t('Volver a vistas anatómicas', 'Back to anatomical views'), '', 'link')
         : '') +
       '</div>'
     : ''
 }
 <div class="mapcanvas ${tool !== 'select' ? 'inking' : ''}"><div class="drawing" style="width:${zoom * 100}%;height:${zoom * 100}%">${drawing(l, obj, unions)}</div></div>
 <div class="legend">${Object.entries(legend)
   .map(([k, v]) => '<span>' + dot(palette[k]) + tr(v) + '</span>')
   .join('')}</div>`;
  const pane = $('.mapcanvas');
  pane.scrollLeft = (pane.scrollWidth - pane.clientWidth) / 2;
}
function vessel(v, l, verbose = false) {
  const d = obj[l][v.id] || {},
    s = state(d),
    marked = s !== 'empty',
    color = palette[s];
  let desc = marked
    ? verbose
      ? details(d)
      : [
          (s === 'clot' && tr('Trombosis')) ||
            d.val ||
            (d.throm && tr('Trombosis') + ' · ' + tr(d.throm)) ||
            d.flow ||
            d.comp ||
            (d.reflux && tr(d.reflux === 'Presente' ? 'Con reflujo' : 'Sin reflujo')) ||
            d.variant ||
            d.test,
          measure(d.mm, 'mm'),
          measure(d.sec, 's'),
        ]
          .filter(Boolean)
          .map(tr)
          .join(' · ') || tr('Otros datos')
    : verbose
      ? tr('Sin valorar')
      : '';
  return btn(
    'edit:' + l + ':' + v.id,
    `<span class="ring" style="${marked ? 'background:' + color + ';border-color:' + color : ''}"></span><span>${esc(tr(v.name))}${!verbose && active === 'B' ? ' · ' + localLeg(l) : ''}${desc ? '<span class="descr" style="color:' + (color === pendingColor ? 'var(--sub)' : color) + '">' + esc(desc) + '</span>' : ''}</span>${icon('chevron-right')}`,
    '',
    'vessel',
  );
}
function renderProtocol() {
  const ls = legs(active),
    total = dict.length * ls.length,
    count = ls.reduce((n, l) => n + filled(obj, l).length, 0);
  const old = $('.groups')?.scrollTop || 0;
  $('#protocol').innerHTML =
    `<div class="head"><h2>${icon('list-checks')}${t('Protocolo', 'Protocol')}</h2><span class="count">${count} / ${total}</span></div><div class="track"><div style="width:${(count / total) * 100}%"></div></div>
 <div class="groups">${regions
   .map((r, i) => {
     const vs = dict.filter((v) => v.r === i),
       open = opens.includes(i),
       n = ls.reduce((sum, l) => sum + vs.filter((v) => state(obj[l][v.id]) !== 'empty').length, 0);
     return (
       btn(
         'group:' + i,
         `<span>${i + 1}</span>${tr(r)}<span class="muted">${n} / ${vs.length * ls.length}</span>${icon(open ? 'chevron-up' : 'chevron-down')}`,
         '',
         'groupHead' + (open ? ' open' : ''),
       ) + (open ? vs.map((v) => ls.map((l) => vessel(v, l)).join('')).join('') : '')
     );
   })
   .join(
     '',
   )}</div><div class="protocolFoot">${btn('report', t('Ver informe', 'View report') + icon('arrow-right'), 'file-text', 'btn soft')}</div>`;
  $('.groups').scrollTop = old;
}
function renderReport() {
  const old = $('#report .scroll')?.scrollTop || 0;
  $('#report').innerHTML =
    `<div class="head"><h2>${icon('file-text')}${t('Informe de exploración', 'Exam report')}</h2><div class="row">${btn('copy', t('Copiar', 'Copy'), 'copy', 'btn')}${btn('share', t('Compartir PDF', 'Share PDF'), 'share-2', 'btn soft')}</div></div><div class="scroll"><div class="spread"><span class="muted">${esc(tr(obj.info.unit))} · ${esc(obj.info.doctor || t('Profesional sin indicar', 'Clinician not specified'))}</span>${btn('patient', t('Editar datos', 'Edit details'), 'pencil', 'link')}</div>
 ${pending.length ? '<div class="unresolved">' + btn('pending', pending.length + ' ' + t('fragmentos por revisar', 'phrases to review'), 'circle-alert', 'warn') + '<div>' + t('Sin incorporar al PDF', 'Excluded from the PDF') + '</div>' + pending.map((x) => '<p>“' + esc(x.raw) + '”</p>').join('') + '</div>' : ''}
 ${reviewToggle()}<div class="reportList">${usedLegs()
   .map((l) => {
     const a = summary(obj, l),
       alertsList = dict.flatMap((v) => alerts(v, obj[l][v.id]).map((s) => tr(v.name) + ' · ' + s));
     return `<div><div class="spread rtitle"><h2>${tr(sides[l])} · ${localLeg(l)}</h2><span class="count">${filled(obj, l).length} / ${dict.length}</span></div>${Object.entries(
       a,
     )
       .map(([k, s]) => '<p class="rsummary"><b>' + k + '</b> · ' + s + '</p>')
       .join(
         '',
       )}${alertsList.length ? btn('ref', alertsList.join(' / '), 'circle-alert', 'warn') : ''}</div>`;
   })
   .join('')}</div>
 <div class="form"><label>${t('Observaciones', 'Notes')}<textarea id="notes" rows="3">${esc(obj.notes)}</textarea></label><label>${t('Conclusión clínica', 'Clinical impression')}<textarea id="conclusion" rows="3">${esc(obj.conclusion)}</textarea></label></div>
 <div class="reportList">${usedLegs()
   .map(
     (l) =>
       '<div><h3 class="rtitle">' +
       localLeg(l) +
       '</h3>' +
       regions
         .map(
           (r, i) =>
             '<div class="rgroup">' +
             tr(r) +
             '</div>' +
             dict
               .filter((v) => v.r === i)
               .map((v) => vessel(v, l, true))
               .join(''),
         )
         .join('') +
       '</div>',
   )
   .join('')}</div></div>`;
  $('#report .scroll').scrollTop = old;
}
function point(svg, e) {
  let pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  let p = pt.matrixTransform(svg.getScreenCTM().inverse());
  return [Math.round(p.x), Math.round(p.y)];
}
$('#map').onpointerdown = (e) => {
  const svg = e.target.closest('svg.anatomy');
  if (!svg || tool === 'select') return;
  e.preventDefault();
  let [x, y] = point(svg, e);
  if (x < 1 || y < 1 || x > 589 || y > 539) return;
  svg.setPointerCapture(e.pointerId);
  let a = {
    path: tool === 'cross' ? `M${x - 6} ${y - 6}l12 12m0 -12l-12 12` : `M${x} ${y}l0 0`,
    color: tool === 'red' ? '#d73644' : tool === 'blue' ? '#165ab2' : '#591f90',
    u: unions,
  };
  svg.querySelector('[id^=ink]').insertAdjacentHTML('beforeend', ink(a));
  stroke = { svg, a, p: e.pointerId };
};
$('#map').onpointermove = (e) => {
  if (!stroke || stroke.p !== e.pointerId || tool === 'cross') return;
  let [x, y] = point(stroke.svg, e);
  if (x < 1 || y < 1 || x > 589 || y > 539) return;
  stroke.a.path += 'L' + x + ' ' + y;
  stroke.svg.querySelector('[id^=ink]').lastChild.setAttribute('d', stroke.a.path);
};
$('#map').onpointerup = $('#map').onpointercancel = (e) => {
  if (!stroke) return;
  remember();
  obj.strokes[stroke.svg.dataset.side].push(stroke.a);
  stroke = null;
  renderVoice();
};
