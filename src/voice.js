let running = false,
  paused = false,
  partial = '',
  rec = null,
  restarts = 0,
  session = 0;
function receive(raw) {
  raw = raw.trim();
  if (!raw) return;
  let plain = normalize(raw)
    .replace(/[,!.?;:]+$/, '')
    .replace(/\bp d f\b/g, 'pdf');
  if (/^(?:reanudar(?: dictado)?|continuar(?: dictado)?|resume(?: dictation)?)$/.test(plain)) {
    paused = false;
    renderVoice();
    return;
  }
  if (/^(?:detener|parar|terminar|finalizar|stop|end)(?: el)? (?:dictado|dictation)$/.test(plain)) {
    stopMic();
    return;
  }
  if (paused) return;
  if (/^(?:pausa|pausar|pause)(?: el)?(?: dictado| dictation)?$/.test(plain)) {
    paused = true;
    renderVoice();
    return;
  }
  if (/^(?:descartar (?:ultima frase|pendiente)|dismiss last phrase)$/.test(plain)) {
    if (pending.length) {
      remember();
      pending.pop();
      render();
    }
    return;
  }
  if (/^(?:ultima frase a notas|move last phrase to notes)$/.test(plain)) {
    if (pending.length) {
      remember();
      obj.notes = [obj.notes, pending.pop().raw].filter(Boolean).join('\n');
      render();
    }
    return;
  }
  if (/^(?:deshacer(?: ultimo| lo ultimo| ultimo hallazgo)?|undo(?: last)?)$/.test(plain)) {
    restore(stack, redo);
    return;
  }
  if (/^(?:rehacer|redo)$/.test(plain)) {
    restore(redo, stack);
    return;
  }
  if (/^(?:cambiar(?: de)? lado|switch sides?)$/.test(plain)) {
    setSide(active === 'D' ? 'I' : 'D');
    return;
  }
  if (/^(?:ver|mostrar|abrir|show|view|open)(?: el| the)? (?:informe|report)$/.test(plain)) {
    report = true;
    expanded = false;
    render();
    return;
  }
  if (
    /^(?:(?:ver|mostrar|abrir|show|view|open) )?(?:(?:las|el|the) )?(?:uniones|valvulas|junctions|valves|mapa|map)$/.test(
      plain,
    )
  ) {
    report = false;
    unions = !/(?:mapa|map)$/.test(plain);
    zoom = 1;
    render();
    return;
  }
  if (/^(?:confirmar revision|confirm review)$/.test(plain)) {
    if (report) {
      setApproved(true);
      renderReport();
      if (approved()) toast(t('Revisión confirmada', 'Review confirmed'));
    } else toast(t('Abre el informe para revisarlo.', 'Open the report to review it.'));
    return;
  }
  if (/^(?:volver(?: a la exploracion)?|exploracion|back|exam)$/.test(plain)) {
    report = false;
    render();
    return;
  }
  if (
    /^(?:generar?|exportar?|descargar?|crear?|generate|export|download|create|save)(?: el| un| the| a)?(?: informe| report)? (?:pdf|pe de efe)$/.test(
      plain,
    )
  ) {
    exportPDF(false, true);
    return;
  }
  if (/^(?:siguiente(?: vaso| estructura)?|next(?: vessel)?)$/.test(plain)) {
    let next = dict.find((v) => legs(active).some((l) => state(obj[l][v.id]) === 'empty'));
    if (next) {
      focus = next.id;
      opens = [next.r];
      render();
      toast(tr(next.name));
      reveal(next.id);
    }
    return;
  }
  let free = raw.match(
    /^(?:añadir |add )?(conclusi[oó]n(?: cl[ií]nica)?|conclusion|impression|observaci[oó]n(?:es)?|observaciones|notas?|notes?|paciente|patient|historia(?: cl[ií]nica)?|record|motivo|indication|profesional|clinician|posici[oó]n|position)\s*[:.,-]?\s+(.+)/i,
  );
  if (free) {
    const k = normalize(free[1]).split(' ')[0],
      v = free[2].trim().replace(/\.$/, '');
    remember();
    if (
      !/^(?:nota|note|observ|conclusion|impression)/.test(k) &&
      v.length > (['motivo', 'indication'].includes(k) ? 500 : 160)
    ) {
      pending.push({ raw });
      render();
      return;
    }
    if (['conclusion', 'impression'].includes(k))
      obj.conclusion = [obj.conclusion, v].filter(Boolean).join('. ');
    else if (/^(?:nota|note|observ)/.test(k)) obj.notes = [obj.notes, v].filter(Boolean).join('. ');
    else
      obj.info[
        {
          paciente: 'name',
          patient: 'name',
          historia: 'record',
          record: 'record',
          motivo: 'reason',
          indication: 'reason',
          profesional: 'doctor',
          clinician: 'doctor',
          posicion: 'position',
          position: 'position',
        }[k]
      ] = v;
    focus = null;
    log.push({ text: raw });
    render();
    return;
  }
  const sequence = raw.split(/[.;!?]\s+(?!\d)/).filter(Boolean);
  if (sequence.length > 1) {
    sequence.forEach(receive);
    return;
  }
  const result = parse(en ? translateSpeech(raw) : raw, active, focus);
  remember();
  log.push({ text: raw });
  active = result.active;
  focus = result.focus;
  for (const { id, l, patch } of result.edits) {
    let old = obj[l][id] || {};
    if (patch.val && old.val && old.val !== patch.val) {
      if (!patch.reflux) delete old.reflux;
      if (!patch.sec && old.sec)
        pending.push({
          raw:
            localLeg(l) +
            ' · ' +
            tr(byId[id].name) +
            ' · ' +
            t('Verificar tiempo previo', 'Verify previous time') +
            ' ' +
            measure(old.sec, 's'),
        });
    }
    obj[l][id] = { ...old, ...patch };
    opens = [byId[id].r];
  }
  if (result.pending.length) pending.push({ raw });
  const x = result.edits.at(-1);
  if (x && !report && tool === 'select') {
    const target = detailOnly.includes(x.id);
    if (target !== unions && (target || !['po', 'sf', 'sp', 'ex', 'm', 's', 'fc'].includes(x.id))) {
      unions = target;
      zoom = 1;
    }
  }
  render();
  if (x) {
    reveal(x.id);
    toast(
      (active === 'B' ? tr(sides.B) : localLeg(x.l)) + ' · ' + tr(byId[x.id].name) + ' · ' + details(x.patch),
    );
  } else if (result.pending.length)
    toast(
      t(
        'Revisa la frase antes de incluirla en el informe.',
        'Review the phrase before including it in the report.',
      ),
    );
  else if (focus) {
    opens = [byId[focus].r];
    render();
    reveal(focus);
    toast(tr(sides[active]) + ' · ' + tr(byId[focus].name));
  } else toast(tr(sides[active]));
}
function reveal(id) {
  if (report) return;
  let row = $('#protocol [data-a$=":' + id + '"]'),
    area = $('.groups');
  if (row && area) area.scrollTop += row.getBoundingClientRect().top - area.getBoundingClientRect().top - 54;
}
function apply() {
  const value = $('#typed').value.trim();
  if (!value) return;
  const existing = log.map((x) => x.text).join('\n');
  if (value === existing) {
    toast(t('El texto ya está registrado.', 'Text already recorded.'));
    return;
  }
  let text = existing && value.startsWith(existing) ? value.slice(existing.length).trim() : value;
  manual = '';
  if (existing && text === value) log = [];
  for (let s of text.split(/\n+/)) receive(s);
  renderVoice();
}
function incoming(type, text, id) {
  if (id !== session || !running) return;
  if (type === 'error') {
    stopMic();
    voiceProblem(text);
    return;
  }
  if (type === 'partial') {
    partial = paused ? '' : text;
    const p = $('#partial');
    if (p) p.textContent = partial;
    return;
  }
  partial = '';
  if ($('#partial')) $('#partial').textContent = '';
  if (type === 'final' && text) {
    restarts = 0;
    receive(text);
  }
}
window.cartoSpeech = incoming;
function stopMic() {
  session++;
  running = false;
  paused = false;
  partial = '';
  native?.postMessage({ action: 'stop' });
  if (rec) {
    rec.onend = null;
    rec.abort();
    rec = null;
  }
  renderVoice();
}
function voiceProblem(msg) {
  popup(
    t('Dictado local', 'Local dictation'),
    '<p>' +
      esc(msg) +
      '</p><p>' +
      t(
        'Comprueba los permisos del micrófono y el paquete de voz del idioma elegido. También puedes escribir o pegar frases y pulsar la flecha.',
        'Check microphone permissions and the speech pack for the selected language. You can also type or paste findings and press the arrow.',
      ) +
      '</p>',
  );
}
async function toggleMic() {
  if (running) {
    stopMic();
    return;
  }
  const lang = t('es-ES', 'en-US'),
    id = ++session;
  restarts = 0;
  if (native) {
    running = true;
    renderVoice();
    native.postMessage({ action: 'listen', lang, id });
    return;
  }
  const Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
  const fail = t(
    'Este navegador no ofrece dictado local en el idioma seleccionado. Usa CartoVena para Mac o un navegador con reconocimiento local.',
    'On-device recognition is unavailable for this language. Use CartoVena for Mac or a browser with local recognition.',
  );
  try {
    if (!Recognizer || !('processLocally' in Recognizer.prototype)) {
      voiceProblem(fail);
      return;
    }
    const options = { langs: [lang], processLocally: true };
    const availability = Recognizer.available ? await Recognizer.available(options) : 'available';
    if (availability !== 'available') {
      if (availability === 'downloadable' || availability === 'downloading') {
        popup(
          t('Instalar idioma', 'Install language'),
          '<p>' +
            t(
              'El navegador necesita descargar el paquete de voz para procesar el audio en este equipo.',
              'The browser needs to download a language pack to process audio on this device.',
            ) +
            '</p>',
          btn('install', t('Instalar', 'Install'), 'download', 'btn primary'),
        );
      } else voiceProblem(fail);
      return;
    }
    if (id !== session) return;
    running = true;
    renderVoice();
    function begin() {
      if (id !== session || !running) return;
      const r = new Recognizer();
      rec = r;
      r.lang = lang;
      r.processLocally = true;
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) incoming('final', res[0].transcript, id);
          else interim += res[0].transcript;
        }
        incoming('partial', interim, id);
      };
      r.onerror = (e) => {
        if (!['aborted', 'no-speech'].includes(e.error))
          incoming(
            'error',
            t('No se pudo iniciar el reconocimiento local. ', 'Could not start local recognition. ') +
              e.error,
            id,
          );
      };
      const start = Date.now();
      r.onend = () => {
        if (id !== session || !running) return;
        if (Date.now() - start > 3000) restarts = 0;
        if (++restarts > 4) incoming('error', fail, id);
        else setTimeout(begin, 350);
      };
      try {
        r.start();
      } catch {
        incoming('error', fail, id);
      }
    }
    begin();
  } catch {
    voiceProblem(fail);
  }
}
