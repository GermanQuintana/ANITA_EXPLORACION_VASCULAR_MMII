const modal = $('#modal');
function popup(title, body, actions = '') {
  modal.innerHTML =
    '<div class="head"><h2>' +
    esc(title) +
    '</h2>' +
    ib('close', 'x', t('Cerrar', 'Close')) +
    '</div><div class="body">' +
    body +
    '</div>' +
    (actions ? '<div class="actions">' + actions + '</div>' : '');
  if (!modal.open) modal.showModal();
  modal.querySelector('.body').scrollTop = 0;
}
const cancel = () => btn('close', t('Cancelar', 'Cancel'));
function input(k, name, value, type = 'text', extra = '', wide = false) {
  return `<label class="${wide ? 'wide' : ''}">${name}<input id="f-${k}" type="${type}" value="${esc(value)}" ${extra}></label>`;
}
function select(k, [title, ...list], value = '') {
  return `<label>${tr(title)}<select id="f-${k}"><option value="">${t('Sin indicar', 'Unspecified')}</option>${list.map((v) => '<option value="' + esc(v) + '" ' + (v === value ? 'selected' : '') + '>' + esc(tr(v)) + '</option>').join('')}</select></label>`;
}
function patient() {
  const p = obj.info,
    positions = [
      'Bipedestación',
      'Decúbito supino',
      'Decúbito prono',
      'Sedestación',
      'Trendelenburg inverso',
      'Mixta',
    ];
  if (p.position && !positions.includes(p.position)) positions.push(p.position);
  popup(
    t('Datos de la exploración', 'Exam details'),
    '<div class="form">' +
      input(
        'name',
        t('Nombre del paciente', 'Patient name'),
        p.name,
        'text',
        'autocomplete="off" maxlength="160"',
        true,
      ) +
      input(
        'record',
        t('N.º de historia', 'Medical record no.'),
        p.record,
        'text',
        'autocomplete="off" maxlength="80"',
      ) +
      input('birth', t('Fecha de nacimiento', 'Date of birth'), p.birth, 'date', 'max="' + today() + '"') +
      input('date', t('Fecha del estudio', 'Exam date'), p.date, 'date', 'required') +
      select('position', [t('Posición', 'Position'), ...positions], p.position) +
      input(
        'unit',
        t('Centro o unidad', 'Facility or department'),
        tr(p.unit),
        'text',
        'maxlength="140"',
        true,
      ) +
      input(
        'doctor',
        t('Profesional responsable', 'Responsible clinician'),
        p.doctor,
        'text',
        'maxlength="150"',
        true,
      ) +
      input('reason', t('Motivo de exploración', 'Indication'), p.reason, 'text', 'maxlength="500"', true) +
      '</div>',
    cancel() + btn('saveP', t('Guardar datos', 'Save details'), 'check', 'btn primary'),
  );
}
function validInputs() {
  return Array.from(modal.querySelectorAll('input')).every((x) => x.reportValidity());
}
const value = (k) => $('#f-' + k).value.trim();
function edit(l, id) {
  const v = byId[id],
    d = obj[l][id] || {};
  popup(
    tr(v.name) + ' · ' + localLeg(l),
    '<p>' +
      tr(regions[v.r]) +
      ' · ' +
      tr(systems[v.sys]) +
      (v.threshold
        ? ' · ' + t('Referencia de reflujo', 'Reflux reference') + ' &gt; ' + num(v.threshold) + ' s'
        : '') +
      '</p>' +
      '<div class="form"><div class="wide"><div class="choice">' +
      ['Competente', 'Incompetente', 'No valorable']
        .map((k, i) => btn('pick:' + i, tr(k), '', d.val === k ? 'selected' : ''))
        .join('') +
      '</div></div>' +
      input(
        'mm',
        t('Diámetro (mm)', 'Diameter (mm)'),
        d.mm || '',
        'number',
        'min="0.001" max="100" step="any" placeholder="—"',
      ) +
      input(
        'sec',
        t('Tiempo de reflujo (s)', 'Reflux time (s)'),
        d.sec || '',
        'number',
        'min="0" max="60" step="any" placeholder="—"',
      ) +
      Object.entries(fields)
        .filter(([k]) => k !== 'val')
        .map(([k, f]) => select(k, f, d[k]))
        .join('') +
      '<label class="wide">' +
      t('Localización y observaciones', 'Location and notes') +
      '<textarea id="f-note" rows="2">' +
      esc(d.note) +
      '</textarea></label></div>',
    btn('remove:' + l + ':' + id, t('Borrar', 'Clear'), 'trash-2', 'link') +
      '<span class="push"></span>' +
      cancel() +
      btn('save:' + l + ':' + id, t('Guardar hallazgo', 'Save finding'), 'check', 'btn primary'),
  );
}
function saveFinding(l, id, remove) {
  if (!remove && !validInputs()) return;
  remember();
  const sel = $('.choice .selected');
  let d = {};
  if (!remove) {
    if (sel) d.val = fields.val[Number(sel.dataset.a.slice(5)) + 1];
    for (let k of ['mm', 'sec', 'note', ...Object.keys(fields).slice(1)])
      if (value(k) !== '')
        d[k] = ['mm', 'sec'].includes(k) ? String(Number(Number(value(k)).toFixed(6))) : value(k);
  }
  obj[l][id] = d;
  focus = active === 'B' ? null : id;
  modal.close();
  render();
  reveal(id);
}
function review() {
  if (!pending.length) {
    modal.close();
    render();
    return;
  }
  popup(
    t('Fragmentos por revisar', 'Review phrases'),
    '<p>' +
      t(
        'Comprueba lo que se ha registrado. Puedes repetir una frase indicando lado, vaso, segmento y unidades, conservarla en observaciones o descartarla.',
        'Check the recorded fields. Repeat a phrase with side, vessel, segment and units, add it to notes or dismiss it.',
      ) +
      '</p>' +
      pending
        .map(
          (x, i) =>
            '<p><b>' +
            esc(x.raw) +
            '</b></p><div class="row">' +
            btn('retry:' + i, t('Corregir', 'Edit'), 'pencil', 'link') +
            btn('note:' + i, t('A notas', 'To notes'), 'plus', 'link') +
            btn('dismiss:' + i, t('Descartar', 'Dismiss'), 'x', 'link') +
            '</div>',
        )
        .join('<hr>'),
  );
}
const option = (a, txt, i) => btn(a, txt, i, 'menuitem');
function menu() {
  popup(
    t('Opciones de exploración', 'Exam options'),
    option('patient', t('Paciente y profesional', 'Patient and clinician'), 'user-round') +
      option('draft', t('Guardar estudio editable', 'Save editable exam'), 'lock-keyhole') +
      option('open', t('Abrir estudio editable', 'Open editable exam'), 'folder-open') +
      option('demo', t('Cargar caso ficticio', 'Load fictional case'), 'flask-conical') +
      option('guide', t('Guía de dictado', 'Voice guide'), 'audio-lines') +
      option('ref', t('Anatomía y criterios de referencia', 'Anatomy and reference criteria'), 'book-open') +
      option('junction', t('Detalle de uniones y válvulas', 'Junction and valve detail'), 'scan-eye') +
      option('png', t('Descargar mapa PNG', 'Download map as PNG'), 'image') +
      option('copy', t('Copiar informe para historia clínica', 'Copy report for health record'), 'copy') +
      option('share', t('Compartir PDF', 'Share PDF'), 'share-2') +
      option('privacy', t('Privacidad y datos', 'Privacy and data'), 'shield-check'),
  );
}
function guide() {
  const samples = [
    t(
      'Derecha. Femoral común permeable, compresible y competente.',
      'Right. Common femoral patent, compressible and competent.',
    ),
    t(
      'Unión safenofemoral incompetente con reflujo de uno coma ocho segundos con Valsalva.',
      'Saphenofemoral junction incompetent with reflux of one point eight seconds with Valsalva.',
    ),
    t(
      'Safena magna en muslo de seis coma cuatro milímetros.',
      'Great saphenous vein in the thigh six point four millimeters.',
    ),
    t('Izquierda. Poplítea sin trombosis.', 'Left. Popliteal without thrombosis.'),
    t('Ambas piernas. Tibiales posteriores compresibles.', 'Both legs. Posterior tibial veins compressible.'),
    t('Conclusión. Reflujo en la unión safenofemoral derecha.', 'Impression. Right saphenofemoral reflux.'),
  ];
  popup(
    t('Guía de dictado', 'Dictation guide'),
    '<p>' +
      t(
        'Activa el micrófono una vez y acepta los permisos del sistema. Habla en frases cortas y deja una pausa entre hallazgos. También puedes escribir, pegar o dictar con el teclado en «Transcripción». Los hallazgos se incorporan automáticamente al mapa y al informe. Indica el lado al empezar. «Bilateral» aplica cada hallazgo a ambos lados hasta cambiar la selección.',
        'Start the microphone once and grant system permissions. Speak in short phrases with a pause between findings. You can also type, paste or use keyboard dictation in Transcript. Findings automatically update the map and report. State the side first. Bilateral applies each finding to both sides until you change it.',
      ) +
      '</p><h3>' +
      t('Prueba una frase', 'Try a phrase') +
      '</h3>' +
      samples.map((s, i) => option('sample:' + i, s, 'play')).join('') +
      '<h3>' +
      t('Órdenes de voz', 'Voice commands') +
      '</h3><p>' +
      t(
        '«Cambiar de lado», «siguiente vaso», «deshacer», «rehacer», «descartar última frase», «última frase a notas», «pausar dictado», «reanudar dictado», «ver informe», «confirmar revisión», «volver», «generar PDF» y «detener dictado».',
        '“Switch sides”, “next vessel”, “undo”, “redo”, “dismiss last phrase”, “move last phrase to notes”, “pause dictation”, “resume dictation”, “view report”, “confirm review”, “back”, “generate PDF” and “stop dictation”.',
      ) +
      '</p><p>' +
      t(
        'Para texto libre, di «paciente», «historia clínica», «profesional», «motivo», «posición», «observaciones» o «conclusión» y el contenido. Para corregir un dato, repite el vaso y el valor. Las modificaciones manuales se hacen desde la lista o el mapa.',
        'For free text, say “patient”, “record”, “clinician”, “indication”, “position”, “notes” or “impression” followed by the text. Repeat a vessel and value to correct a field. Select any row or vessel to edit manually.',
      ) +
      '</p><p>' +
      t(
        'Indica muslo, rodilla o pierna para la safena magna. Los tiempos se registran sin deducir competencia. Tras revisar los datos, marca la casilla del informe o di «confirmar revisión» en esa vista para retirar la marca de borrador. El gris indica valoración pendiente, el azul competencia, el rojo incompetencia y el morado trombosis. El morado tiene prioridad. El mapa muestra diámetro (Ø) y tiempo de reflujo. Di «ver uniones» o «ver mapa» para cambiar de vista. En pausa se mantiene el micrófono para reconocer «reanudar dictado». Al detenerlo se libera.',
        'Specify thigh, knee or leg for the great saphenous vein. Times do not determine competence automatically. After checking the report, use its review checkbox or say “confirm review” on that screen to remove the draft label. Blue means competent, red means incompetent, light gray means pending and purple indicates thrombosis. Purple takes priority. The map shows diameter (Ø) and reflux duration. Say “show junctions” or “show map” to change views. While paused, the microphone listens for “resume dictation”. Stop to release it.',
      ) +
      '</p>' +
      option('ref', t('Criterios y anatomía', 'Criteria and anatomy'), 'book-open'),
  );
  modal.samples = samples;
}
function refs() {
  popup(
    t('Anatomía y criterios', 'Anatomy and criteria'),
    '<h3>' +
      t('Cartografía esquemática', 'Schematic mapping') +
      '</h3><p>' +
      t(
        'La safena magna sigue el trayecto medial. La menor asciende por la cara posterior y su terminación es variable. Las líneas discontinuas representan trayectos posibles. La extensión craneal y la conexión intersafena de Giacomini se registran por separado. La safena anterior también se reconoce como accesoria anterior.',
        'The great saphenous vein runs medially. The small saphenous vein ascends posteriorly and its termination varies. Dashed lines show possible courses. Thigh extension and the Giacomini intersaphenous connection are recorded separately. Anterior accessory saphenous is recognized as anterior saphenous.',
      ) +
      '</p><h3>' +
      t('Tiempo de flujo retrógrado', 'Reversed flow duration') +
      '</h3><p>' +
      t(
        'Más de 1 s en femoral común, femoral y poplítea. Más de 0,5 s en troncos safenos, femoral profunda, tibiales y perforantes. En perforantes de pacientes C2 se consideran conjuntamente el flujo hacia fuera de más de 0,5 s y el diámetro superior a 3,5 mm.',
        'Over 1 s for common femoral, femoral and popliteal veins. Over 0.5 s for saphenous trunks, deep femoral, tibial and perforating veins. In C2 patients, consider both outward flow over 0.5 s and perforator diameter over 3.5 mm.',
      ) +
      '</p><p>' +
      t(
        'Documentar la posición y la maniobra. En bipedestación si es posible, Valsalva o aumento distal en femoral común y unión safenofemoral, y aumento distal en segmentos inferiores. Los avisos son referencias para revisión profesional.',
        'Record position and maneuver. Standing when feasible, use Valsalva or distal augmentation at the common femoral vein and SFJ, and distal augmentation further down. Flags are for professional review.',
      ) +
      '</p><p><a target="_blank" rel="noopener noreferrer" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11523430/">SVS / AVF / AVLS · 2023, § 1.3–1.4 ↗</a><br><a target="_blank" rel="noopener noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/38008181/">AVLS / AVF / UIP · 2024 ↗</a></p>',
  );
}
function policy(k) {
  let pages = {
    legal: [
      t('Aviso legal', 'Legal notice'),
      t(
        'CartoVena es un prototipo local de documentación para profesionales de cirugía vascular. Está pendiente de validación clínica y técnica por la unidad. Utiliza datos ficticios durante las pruebas.',
        'CartoVena is a local documentation prototype for vascular surgery professionals. Clinical and technical validation by the unit is pending. Use fictional data for testing.',
      ),
      t(
        'Verifica el lado, los vasos, las medidas, los negativos y las conclusiones antes de incorporar el informe a la historia. La cartografía es esquemática. El dictado y las reglas de interpretación pueden cometer errores. El profesional es responsable de revisar el documento.',
        'Check side, vessels, measurements, negative findings and conclusions before filing. The map is schematic. Recognition and interpretation can make errors. The clinician is responsible for reviewing the document.',
      ),
      t(
        'Esta copia local carece de prestador web identificado. Antes de su publicación o uso asistencial, la entidad debe completar su razón social, domicilio, identificación fiscal, datos registrales y contacto, revisar las condiciones de uso y valorar los requisitos regulatorios aplicables.',
        'This local copy has no identified hosting provider. Before publication or clinical use, the deploying entity must supply its registered name, address, tax and registration details and contact, review the terms of use and assess regulatory requirements.',
      ),
    ],
    privacy: [
      t('Política de privacidad', 'Privacy policy'),
      t(
        'El nombre o identificador, la fecha de nacimiento, los datos del profesional, el dictado, los dibujos y los hallazgos se usan para preparar el informe. La aplicación los mantiene en memoria. Al iniciar una nueva exploración se vacían la sesión y el historial de cambios. No hay cuenta, base de datos central ni envío automático.',
        'Name or ID, date of birth, clinician details, dictation, drawings and findings are used to prepare the report. The app keeps them in memory. A new exam clears the session and undo history. There is no account, central database or automatic sending.',
      ),
      t(
        'El micrófono requiere permiso. El dictado integrado exige reconocimiento en el dispositivo. Si usas el dictado del teclado, revisa los ajustes y la privacidad de ese servicio. La aplicación no guarda audio. La instalación de paquetes de voz puede necesitar internet. Los archivos exportados y las copias del portapapeles siguen bajo control del usuario y del sistema operativo. Los estudios editables se cifran con tu contraseña. Los PDF y PNG se exportan sin cifrar. Usa solo canales autorizados.',
        'The microphone requires permission. Built-in dictation requires on-device recognition. If using keyboard dictation, review that service’s settings and privacy terms. The app does not save audio. Speech pack installation may require internet. Exports and clipboard copies remain under user and operating system control. Editable exams use password encryption. PDFs and PNGs are unencrypted. Use only approved channels.',
      ),
      t(
        'Antes de tratar datos reales, el centro debe identificar al responsable y a su delegado de protección de datos, fijar finalidad, base jurídica, excepción para datos de salud, destinatarios, transferencias y conservación e informar sobre acceso, rectificación, supresión, limitación, oposición y portabilidad cuando procedan. En España se puede reclamar ante la AEPD.',
        'Before processing real data the facility must identify the controller and data protection officer, establish purpose, lawful basis, health data condition, recipients, transfers and retention and explain applicable access, rectification, erasure, restriction, objection and portability rights. In Spain complaints may be made to the AEPD.',
      ),
    ],
    cookies: [
      t('Política de cookies', 'Cookie policy'),
      t(
        'Esta versión no instala cookies, ni emplea almacenamiento local persistente, analítica, píxeles de seguimiento o publicidad. El idioma y el tema elegido se conservan solo mientras permanezca abierta la sesión.',
        'This version sets no cookies and uses no persistent local storage, analytics, tracking pixels or ads. Language and theme are kept only while the session is open.',
      ),
      t(
        'Las fuentes, los iconos y las bibliotecas se incluyen en la aplicación. Los enlaces a fuentes externas se abren a petición del usuario y se rigen por la política del sitio de destino. Si se aloja en un servidor, el centro deberá revisar también el tratamiento del proveedor de alojamiento.',
        'Fonts, icons and libraries are bundled. External references open on request and follow the destination site’s policy. If hosted, the facility must review the hosting provider’s data practices.',
      ),
    ],
  };
  const [name, ...body] = pages[k];
  popup(
    name,
    body.map((s) => '<p>' + s + '</p>').join('') +
      '<div class="muted">CartoVena 1.2 · 12/12/2026</div>' +
      Object.entries(pages)
        .filter(([a]) => a !== k)
        .map(([a, [title]]) => option(a, title, 'chevron-right'))
        .join(''),
  );
}
function reset(demo) {
  cancelTyping();
  stopMic(false);
  $('#report').innerHTML = '';
  modal.innerHTML = '';
  window.shareFile = null;
  reviewSnapshot = '';
  $('#toast').classList.remove('show');
  obj = fresh();
  mapLeg = active = 'D';
  log = [];
  manual = '';
  pending = [];
  focus = null;
  stack = [];
  redo = [];
  opens = [0];
  report = false;
  tool = 'select';
  unions = false;
  zoom = 1;
  toolbox = false;
  expanded = false;
  if (demo) {
    obj.demo = true;
    obj.info.name = t('Caso ficticio · Demostración', 'Fictional example · Demo');
    obj.info.record = 'DEMO-01';
    obj.info.position = 'Bipedestación';
    obj.info.reason = t('Cartografía venosa bilateral.', 'Bilateral venous mapping.');
    active = 'B';
    const normal = { val: 'Competente', comp: 'Compresible', flow: 'Permeable' };
    for (let l of both) for (let id of ['fc', 'f', 'fp', 'po', 'tp', 'pe']) obj[l][id] = { ...normal };
    Object.assign(obj.D, {
      fc: { ...normal, mm: '11.2', sec: '0.2', test: 'Valsalva' },
      sf: { val: 'Incompetente', reflux: 'Presente', mm: '8.4', sec: '1.9', test: 'Valsalva' },
      tm: { val: 'Incompetente', sec: '1.9' },
      pm: { val: 'Incompetente', sec: '2.1' },
      m: { val: 'Incompetente', mm: '6.4', sec: '2.1', test: 'Compresión distal' },
      l: { val: 'Incompetente', mm: '4.8', sec: '1.6' },
      gm: { throm: 'Presente', comp: 'No compresible' },
      sp: { val: 'Competente', mm: '3.6', sec: '0.2' },
      s: { val: 'Competente', mm: '2.9' },
      g: { variant: 'Presente', val: 'Competente', mm: '3.2' },
    });
    Object.assign(obj.I, {
      sf: { val: 'Competente', mm: '5.4' },
      s: { val: 'Competente', mm: '3.2' },
      m: { val: 'Competente', mm: '4.2' },
    });
    obj.conclusion = t(
      'Incompetencia de la unión safenofemoral y de la safena magna derechas. Trombosis gemelar medial derecha.',
      'Right saphenofemoral junction and great saphenous incompetence. Right medial gastrocnemius vein thrombosis.',
    );
  }
  render();
}
function run(action) {
  const [a, k, id] = action.split(':');
  if (!['apply', 'freshText', 'clear', 'replace'].includes(a)) flushTyping();
  editBatch = null;
  if (!['pick', 'install', 'encrypt', 'decrypt', 'save', 'remove', 'saveP'].includes(a)) modal.close();
  switch (a) {
    case 'close':
      break;
    case 'more':
      menu();
      break;
    case 'draft':
    case 'open':
      draftDialog(a === 'open');
      break;
    case 'decrypt':
    case 'encrypt':
      draftIO(a === 'decrypt');
      break;
    case 'patient':
      patient();
      break;
    case 'saveP':
      if (!validInputs()) return;
      modal.close();
      remember();
      for (let key of Object.keys(obj.info)) obj.info[key] = value(key);
      if (obj.info.unit === words['Unidad de Cirugía Vascular']) obj.info.unit = 'Unidad de Cirugía Vascular';
      render();
      break;
    case 'edit':
      edit(k, id);
      break;
    case 'pick': {
      let old = $('.choice .selected'),
        choice = $('[data-a="pick:' + k + '"]');
      old?.classList.remove('selected');
      if (old !== choice) choice.classList.add('selected');
      break;
    }
    case 'remove':
    case 'save':
      saveFinding(k, id, a === 'remove');
      break;
    case 'side':
      setSide(k);
      break;
    case 'showleg':
      mapLeg = k;
      renderMap();
      break;
    case 'explore':
    case 'report':
      report = a === 'report';
      expanded = false;
      render();
      break;
    case 'lang':
      if (busy) return;
      $('#toast').classList.remove('show');
      stopMic();
      en = !en;
      native?.postMessage({ action: 'lang', en });
      focus = null;
      render();
      break;
    case 'theme':
      document.documentElement.classList.toggle('dark');
      render();
      break;
    case 'mic':
      toggleMic();
      break;
    case 'keyboard':
      stopMic();
      $('#typed').focus();
      $('#typed').setSelectionRange($('#typed').value.length, $('#typed').value.length);
      toast(
        t(
          'Activa el dictado del teclado aquí o pega la transcripción.',
          'Start keyboard dictation here or paste the transcript.',
        ),
      );
      break;
    case 'install': {
      let r = window.SpeechRecognition || window.webkitSpeechRecognition;
      const notice = t(
        'Descargando el idioma para el dictado local…',
        'Downloading the language for on-device dictation…',
      );
      popup(
        t('Dictado local', 'Local dictation'),
        '<p id="installing" role="status">' + notice + '</p>',
        cancel(),
      );
      const message = $('#installing');
      if (!r?.install) return voiceProblem(t('Instalación no disponible', 'Installation not available'));
      r.install({ langs: [t('es-ES', 'en-US')], processLocally: true })
        .then((ok) => {
          if (!modal.open || !message.isConnected) return;
          if (!ok) return voiceProblem(t('Instalación fallida', 'Installation failed'));
          popup(
            t('Idioma instalado', 'Language installed'),
            '<p>' + t('Ya puedes dictar en este equipo.', 'You can now dictate on this device.') + '</p>',
            btn('mic', t('Iniciar dictado', 'Start dictation'), 'mic', 'btn primary'),
          );
        })
        .catch((err) => {
          if (modal.open && message.isConnected) voiceProblem(err.message);
        });
      break;
    }
    case 'example':
      receive(cases()[k]);
      break;
    case 'sample':
      receive(modal.samples[k]);
      break;
    case 'apply':
      apply();
      break;
    case 'freshText':
    case 'clear':
      cancelTyping();
      manual = '';
      log = [];
      renderVoice();
      if (a === 'freshText') $('#typed').focus();
      break;
    case 'undo':
      restore(stack, redo);
      break;
    case 'redo':
      restore(redo, stack);
      break;
    case 'pending':
      review();
      break;
    case 'retry':
    case 'dismiss':
    case 'note': {
      remember();
      let x = pending.splice(Number(k), 1)[0].raw;
      if (a === 'note') obj.notes = [obj.notes, x].filter(Boolean).join('\n');
      if (a === 'retry') {
        manual = x;
        log = [];
        render();
        $('#typed').focus();
        return;
      }
      render();
      review();
      break;
    }
    case 'group':
      opens = opens.includes(+k) ? [] : [+k];
      renderProtocol();
      $('.groups').scrollTop = 0;
      break;
    case 'junction':
      report = false;
      unions = !unions;
      zoom = 1;
      render();
      break;
    case 'expand':
      expanded = !expanded;
      zoom = 1;
      renderMap();
      break;
    case 'minus':
    case 'plus':
      zoom = Math.max(1, Math.min(3, zoom + (a === 'plus' ? 0.35 : -0.35)));
      renderMap();
      break;
    case 'draw':
      toolbox = !toolbox;
      tool = 'select';
      renderMap();
      break;
    case 'ink':
      tool = k;
      renderMap();
      break;
    case 'erase':
      remember();
      for (let l of [active === 'B' ? mapLeg : active])
        obj.strokes[l] = obj.strokes[l].filter((x) => x.u !== unions);
      render();
      break;
    case 'demo':
    case 'new':
      if (busy) return;
      if (dirty())
        popup(
          a === 'new' ? t('Nueva exploración', 'New exam') : t('Caso ficticio', 'Fictional example'),
          '<p>' +
            t(
              'Se eliminarán los datos de la sesión actual, incluidos los cambios sin exportar.',
              'All current session data, including unexported changes, will be cleared.',
            ) +
            '</p>',
          cancel() + btn('replace:' + a, t('Continuar', 'Continue'), '', 'btn danger'),
        );
      else reset(a === 'demo');
      break;
    case 'replace':
      reset(k === 'demo');
      break;
    case 'guide':
      guide();
      break;
    case 'ref':
      refs();
      break;
    case 'privacy':
    case 'legal':
    case 'cookies':
      policy(a);
      break;
    case 'pdf':
    case 'share':
      exportPDF(a === 'share', false);
      break;
    case 'force':
      exportPDF(k === 'share', false, true);
      break;
    case 'doShare':
      navigator.share({ files: [window.shareFile] }).catch((e) => {
        if (e.name !== 'AbortError') toast(e.message);
      });
      window.shareFile = null;
      break;
    case 'copy':
      copyReport();
      break;
    case 'png':
      exportMaps();
      break;
  }
}
document.addEventListener('click', (e) => {
  let button = e.target.closest('[data-a]');
  if (button) {
    run(button.dataset.a);
    return;
  }
  let hit = e.target.closest('[data-v]');
  if (hit && tool === 'select') {
    flushTyping();
    edit(hit.closest('[data-side]').dataset.side, hit.dataset.v);
  }
});
document.addEventListener('input', (e) => {
  let k = e.target.id;
  if (k === 'approved') {
    setApproved(e.target.checked);
    e.target.checked = approved();
    return;
  }
  if (['typed', 'notes', 'conclusion'].includes(k)) {
    setApproved(false);
    if ($('#approved')) $('#approved').checked = false;
  }
  if (k === 'typed') queueTyping(e.target);
  if (['notes', 'conclusion'].includes(k)) obj[k] = e.target.value;
});
document.addEventListener('compositionstart', (e) => {
  if (e.target.id !== 'typed') return;
  clearTimeout(typedTimer);
  composing = true;
});
document.addEventListener('compositionend', (e) => {
  if (e.target.id !== 'typed') return;
  composing = false;
  queueTyping(e.target);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && expanded && !modal.open) {
    run('expand');
    return;
  }
  if (e.target.id === 'typed' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    apply();
    return;
  }
  if (modal.open || /^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(e.target.tagName)) return;
  if (e.code === 'Space' && !e.repeat) {
    e.preventDefault();
    toggleMic();
  }
  if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
    e.preventDefault();
    run(e.shiftKey ? 'redo' : 'undo');
  }
});
window.addEventListener('beforeunload', (e) => {
  if (!native && dirty()) {
    e.preventDefault();
    e.returnValue = '';
  }
});
window.cartoDirty = dirty;
window.cartoSaved = (ok, file) => {
  if (ok) toast(t('Guardado en Descargas · ', 'Saved to Downloads · ') + file);
  else popup(t('Error al guardar', 'Save failed'), esc(file));
};
