let running = false,
  paused = false,
  partial = '',
  rec = null,
  microphone = null,
  restarts = 0,
  session = 0;
let typedTimer,
  editBatch,
  composing = false;
const historyText = () => log.map((x) => x.text).join('\n');

function voiceCommand(raw) {
  let plain = normalize(raw)
    .replace(/[,!.?;:]+$/, '')
    .replace(/\bp d f\b/g, 'pdf');
  if (/^(?:reanudar(?: dictado)?|continuar(?: dictado)?|resume(?: dictation)?)$/.test(plain)) {
    paused = false;
    renderVoice();
    return true;
  }
  if (/^(?:detener|parar|terminar|finalizar|stop|end)(?: el)? (?:dictado|dictation)$/.test(plain)) {
    stopMic();
    return true;
  }
  if (paused) return true;
  if (/^(?:pausa|pausar|pause)(?: el)?(?: dictado| dictation)?$/.test(plain)) {
    paused = true;
    renderVoice();
    return true;
  }
  if (/^(?:descartar (?:ultima frase|pendiente)|dismiss last phrase)$/.test(plain)) {
    if (pending.length) {
      remember();
      pending.pop();
      render();
    }
    return true;
  }
  if (/^(?:ultima frase a notas|move last phrase to notes)$/.test(plain)) {
    if (pending.length) {
      remember();
      obj.notes = [obj.notes, pending.pop().raw].filter(Boolean).join('\n');
      render();
    }
    return true;
  }
  if (/^(?:deshacer(?: ultimo| lo ultimo| ultimo hallazgo)?|undo(?: last)?)$/.test(plain)) {
    restore(stack, redo);
    return true;
  }
  if (/^(?:rehacer|redo)$/.test(plain)) {
    restore(redo, stack);
    return true;
  }
  if (/^(?:cambiar(?: de)? lado|switch sides?)$/.test(plain)) {
    setSide(active === 'D' ? 'I' : 'D');
    return true;
  }
  if (/^(?:ver|mostrar|abrir|show|view|open)(?: el| the)? (?:informe|report)$/.test(plain)) {
    report = true;
    expanded = false;
    render();
    return true;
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
    return true;
  }
  if (/^(?:confirmar revision|confirm review)$/.test(plain)) {
    if (report) {
      setApproved(true);
      renderReport();
      if (approved()) toast(t('Revisión confirmada', 'Review confirmed'));
    } else toast(t('Abre el informe para revisarlo.', 'Open the report to review it.'));
    return true;
  }
  if (/^(?:volver(?: a la exploracion)?|exploracion|back|exam)$/.test(plain)) {
    report = false;
    render();
    return true;
  }
  if (
    /^(?:generar?|exportar?|descargar?|crear?|generate|export|download|create|save)(?: el| un| the| a)?(?: informe| report)? (?:pdf|pe de efe)$/.test(
      plain,
    )
  ) {
    exportPDF(false, true);
    return true;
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
    return true;
  }
  return false;
}

// One delivery is one undo step. Keep the original text, including punctuation,
// so the OS dictation field can continue editing without replaying old findings.
function receive(raw, commands = true, keepEditor = false) {
  raw = raw.trim();
  if (!raw || (commands && voiceCommand(raw))) return;
  const before = snapshot();
  const sentences = raw
    .replace(
      /^(paciente|patient|conclusi[oó]n|impression|observaciones|notas|notes|motivo|indication)\.\s+/gim,
      '$1 ',
    )
    .split(/\n+|[;!]\s*|\.(?!\d)\s+(?!\d)/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (!sentences.length) return;
  remember();
  const changes = [];
  let fieldsChanged = false;
  for (const [index, sentence] of sentences.entries()) {
    const turn = keepEditor ? 1 : log.length + 1;
    if (record(sentence, changes, index ? turn : log.length, turn) === 'field') fieldsChanged = true;
  }
  const x = changes.at(-1);
  if (keepEditor) log = [];
  const affected = [...new Map(changes.map(({ id, l }) => [id + l, { id, l }])).values()];
  log.push({ text: keepEditor ? $('#typed').value.trim() : raw, affected, fieldsChanged });
  if (x && !report && tool === 'select') {
    const target = detailOnly.includes(x.id);
    if (target !== unions && (target || !['po', 'sf', 'sp', 'ex', 'm', 's', 'fc'].includes(x.id))) {
      unions = target;
      zoom = 1;
    }
  }
  if (focus) opens = [byId[focus].r];
  render(keepEditor);
  if (focus) reveal(focus);
  if (!x && !fieldsChanged && !pending.length) {
    toast(tr(sides[active]) + (focus ? ' · ' + tr(byId[focus].name) : ''));
  } else $('#toast').classList.remove('show');
  return before;
}

function speechText(value) {
  return en ? translateSpeech(value) : value;
}

function segmentQuestion(turn = log.length) {
  const x = pending.at(-1);
  if (!x?.segment || x.side !== active || x.en !== en || x.turn !== turn) return '';
  return t(
    'Safena magna · Di «muslo», «rodilla» o «pierna»',
    'Great saphenous · Say “thigh”, “knee” or “calf”',
  );
}

function record(raw, changes, previousTurn, turn) {
  let free = raw.match(
    /^(?:añadir |add )?(conclusi[oó]n(?: cl[ií]nica)?|conclusion|impression|observaci[oó]n(?:es)?|observaciones|notas?|notes?|paciente|patient|historia(?: cl[ií]nica)?|record|motivo|indication|profesional|clinician|posici[oó]n|position)\s*[:.,-]?\s+(.+)/i,
  );
  if (free) {
    const k = normalize(free[1]).split(' ')[0],
      v = free[2].trim().replace(/\.$/, '');
    if (
      !/^(?:nota|note|observ|conclusion|impression)/.test(k) &&
      v.length > (['motivo', 'indication'].includes(k) ? 500 : 160)
    ) {
      pending.push({ raw });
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
    return 'field';
  }
  let text = speechText(raw);
  let result;
  // A later answer only resolves the immediately preceding question on this side.
  if (
    segmentQuestion(previousTurn) &&
    /^(?:en (?:el |la )?|a nivel de la |a nivel del )?(?:muslo|rodilla|pierna|pantorrilla)\b/.test(
      normalize(text),
    )
  ) {
    const prev = pending.at(-1);
    const joined = speechText(prev.raw).replace(/[.,;!\s]+$/, '') + ' ' + text;
    const candidate = parse(joined, active, null);
    if (!candidate.pending.length && candidate.edits.every((e) => ['m', 'l', 'k'].includes(e.id))) {
      result = candidate;
      pending.pop();
    }
  }
  result ||= parse(text, active, focus);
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
  if (result.pending.length) {
    pending.push(result.needsSegment ? { raw, segment: true, side: active, en, turn } : { raw });
  }
  changes.push(...result.edits);
}
function reveal(id) {
  if (report) return;
  let row = $('#protocol [data-a$=":' + id + '"]'),
    area = $('.groups');
  if (row && area) area.scrollTop += row.getBoundingClientRect().top - area.getBoundingClientRect().top - 54;
}
function cancelTyping() {
  clearTimeout(typedTimer);
  typedTimer = editBatch = null;
  composing = false;
}
function queueTyping(el) {
  clearTimeout(typedTimer);
  manual = el.value;
  if (!manual.trim()) {
    log = [];
    cancelTyping();
    renderFeedback();
    return;
  }
  if (!composing) typedTimer = setTimeout(() => apply(true), 850);
  renderFeedback();
}
function flushTyping() {
  if (typedTimer && !composing) apply(true);
}
function apply(automatic = false) {
  const value = $('#typed').value.trim();
  clearTimeout(typedTimer);
  typedTimer = null;
  if (!value || composing) return;
  manual = '';
  if (value === historyText()) {
    renderFeedback();
    return;
  }
  // An edit to the current input replaces that batch only. Never undo intervening
  // manual edits, speech results or a switch to another leg.
  if (editBatch && snapshot() === editBatch.after && stack.at(-1) === editBatch.before) {
    ({ obj, active, focus, pending, log } = JSON.parse(stack.pop()));
  }
  const existing = historyText();
  const appended = existing && value.startsWith(existing);
  const text = appended ? value.slice(existing.length).trim() : value;
  const before = receive(text, false, true);
  if (before) {
    editBatch = automatic ? { before, after: snapshot() } : null;
  }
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
    flushTyping();
    editBatch = null;
    restarts = 0;
    receive(text);
  }
}
window.cartoSpeech = incoming;
function stopMic(keepLast = true) {
  const last = keepLast && running && !paused ? partial.trim() : '';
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
  microphone?.stop();
  microphone = null;
  if (last) {
    flushTyping();
    receive(last, false);
  } else renderVoice();
}
function voiceProblem(msg) {
  popup(
    t('Dictado local', 'Local dictation'),
    '<p>' +
      esc(msg) +
      '</p><p>' +
      t(
        'Comprueba los permisos y el paquete de voz del idioma elegido. También puedes usar el dictado del teclado en «Transcripción» o pegar frases. Se aplican automáticamente al mapa y al informe.',
        'Check permissions and the installed speech language. You can also use keyboard dictation in Transcript or paste findings. They are applied to the map and report automatically.',
      ) +
      '</p>',
    btn('keyboard', t('Ir a Transcripción', 'Go to transcript'), 'keyboard', 'btn primary'),
  );
}
async function toggleMic() {
  flushTyping();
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
    if (id !== session) return;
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
    running = true;
    renderVoice();
    // Keep a single local audio track across restarts. Stop even if a permission
    // dialog completed after the user had already stopped or changed languages.
    if (navigator.mediaDevices?.getUserMedia) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const track = stream.getAudioTracks()[0];
      if (id !== session || !running) {
        track?.stop();
        return;
      }
      microphone = track;
      if (track)
        track.onended = () => {
          if (microphone === track)
            incoming('error', t('Se ha desconectado el micrófono.', 'Microphone disconnected.'), id);
        };
    }
    function begin() {
      if (id !== session || !running) return;
      const r = new Recognizer();
      rec = r;
      r.lang = lang;
      r.processLocally = true;
      r.continuous = true;
      r.interimResults = true;
      let silence, noText;
      r.onspeechstart = () => {
        clearTimeout(noText);
        noText = setTimeout(() => {
          if (rec !== r || !running || id !== session || paused || partial) return;
          const el = $('#partial');
          if (el)
            el.innerHTML =
              t(
                'El navegador detecta voz, pero aún no devuelve texto. ',
                'Speech detected, but the browser has returned no text yet. ',
              ) + btn('keyboard', t('Usar dictado del teclado', 'Use keyboard dictation'), '', 'link');
        }, 9500);
      };
      r.onresult = (e) => {
        if (rec !== r || !running || id !== session) return;
        clearTimeout(noText);
        clearTimeout(silence);
        const parts = [];
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i];
          if (!res.isFinal) parts.push(res[0].transcript);
          else if (i >= e.resultIndex) incoming('final', res[0].transcript, id);
        }
        const interim = parts.join(' ').trim();
        incoming('partial', interim, id);
        // Some on-device recognizers only finalize when asked to stop.
        if (interim)
          silence = setTimeout(() => {
            if (rec === r && running && id === session) r.stop();
          }, 1550);
      };
      r.onerror = (e) => {
        if (rec !== r) return;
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
        clearTimeout(noText);
        clearTimeout(silence);
        if (rec !== r || id !== session || !running) return;
        rec = null;
        if (partial && !paused) {
          const last = partial;
          partial = '';
          flushTyping();
          receive(last, false);
        }
        if (Date.now() - start > 3000) restarts = 0;
        if (++restarts > 4) incoming('error', fail, id);
        else setTimeout(begin, 350);
      };
      try {
        if (microphone) r.start(microphone);
        else r.start();
      } catch {
        incoming('error', fail, id);
      }
    }
    begin();
  } catch (error) {
    if (id !== session) return;
    if (running) stopMic();
    voiceProblem(
      error.name === 'NotAllowedError'
        ? t('Falta permiso para usar el micrófono.', 'Microphone permission required.')
        : fail,
    );
  }
}
window.addEventListener('pagehide', () => {
  if (running) stopMic();
});
