const draftMax = 16000000;
async function derive(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    key,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}
function draftDialog(open) {
  if (!crypto.subtle) {
    popup(t('Borradores', 'Drafts'), t('Hace falta un entorno con Web Crypto.', 'Web Crypto is required.'));
    return;
  }
  stopMic();
  popup(
    open
      ? t('Abrir estudio editable', 'Open editable exam')
      : t('Guardar estudio editable', 'Save editable exam'),
    (open
      ? '<label>' +
        t('Archivo .cartovena', 'File .cartovena') +
        '<input id="draftfile" type="file" accept=".cartovena" required></label>'
      : '') +
      '<p>' +
      (open
        ? t('Al abrirlo se sustituirá la exploración actual.', 'Opening this file replaces the current exam.')
        : t(
            'Guarda una copia cifrada de los hallazgos, dibujos y fragmentos pendientes. Elige una contraseña de al menos 12 caracteres. No se puede recuperar si la olvidas.',
            'Save an encrypted copy of findings, drawings and pending phrases. Choose at least 12 characters. Forgotten passwords cannot be recovered.',
          )) +
      '</p>' +
      input(
        'pass',
        t('Contraseña', 'Password'),
        '',
        'password',
        'autocomplete="off" required minlength="12"',
      ) +
      (open
        ? ''
        : input(
            'again',
            t('Repite la contraseña', 'Repeat password'),
            '',
            'password',
            'autocomplete="off" required',
          )) +
      '<p id="draftmsg" role="status"></p>',
    cancel() +
      btn(
        open ? 'decrypt' : 'encrypt',
        open ? t('Abrir y sustituir', 'Open and replace') : t('Guardar copia', 'Save a copy'),
        'lock-keyhole',
        'btn primary',
      ),
  );
}
function checkedDraft(input) {
  const { obj: o, active: side, pending: queue, manual: text } = input;
  if (
    !['D', 'I', 'B'].includes(side) ||
    !queue.every((x) => typeof x.raw === 'string') ||
    typeof text !== 'string'
  )
    throw Error();
  const blank = fresh();
  for (let k of Object.keys(blank.info))
    if (typeof o.info[k] !== 'string' || o.info[k].length > 1000) throw Error();
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(o.info.date) ||
    typeof o.notes !== 'string' ||
    typeof o.conclusion !== 'string'
  )
    throw Error();
  for (let l of both) {
    if (!Array.isArray(o.strokes[l])) throw Error();
    for (let a of o.strokes[l])
      if (
        typeof a.path !== 'string' ||
        !/^[MmLl0-9 .-]+$/.test(a.path) ||
        !['#d73644', '#165ab2', '#591f90'].includes(a.color)
      )
        throw Error();
    for (let [key, d] of Object.entries(o[l])) {
      if (!Object.hasOwn(byId, key)) throw Error();
      for (let [k, v] of Object.entries(d)) {
        if (typeof v !== 'string') throw Error();
        if (k === 'note') continue;
        if (k === 'mm' || k === 'sec') {
          if (!/^\d{1,3}(?:\.\d{1,6})?$/.test(v)) throw Error();
        } else if (!Object.hasOwn(fields, k) || !fields[k].slice(1).includes(v)) throw Error();
      }
    }
  }
  return input;
}
async function draftIO(open) {
  if (!validInputs()) return;
  const password = $('#f-pass').value,
    ui = $('#draftmsg');
  if (password.length < 12 || (!open && password !== $('#f-again').value)) {
    ui.textContent = t(
      'Comprueba la longitud y la coincidencia de las contraseñas.',
      'Check password length and matching.',
    );
    return;
  }
  let b = modal.querySelector('.primary');
  b.disabled = true;
  ui.textContent = t('Procesando…', 'Processing…');
  try {
    if (open) {
      const file = $('#draftfile').files[0];
      if (file.size > draftMax) throw Error();
      const pack = new Uint8Array(await file.arrayBuffer());
      if (new TextDecoder().decode(pack.slice(0, 4)) !== 'CV01') throw Error();
      const key = await derive(password, pack.slice(4, 20));
      const dec = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: pack.slice(20, 32) },
        key,
        pack.slice(32),
      );
      let snap = checkedDraft(JSON.parse(new TextDecoder().decode(dec)));
      if (!modal.open || !ui.isConnected) return;
      reset(false);
      obj = snap.obj;
      active = snap.active;
      pending = snap.pending;
      manual = snap.manual;
      report = true;
      render();
      toast(t('Estudio abierto', 'Exam opened'));
    } else {
      const data = new TextEncoder().encode(JSON.stringify(checkedDraft({ obj, active, pending, manual })));
      if (data.length + 48 > draftMax) throw Error();
      const salt = crypto.getRandomValues(new Uint8Array(16)),
        iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await derive(password, salt);
      const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
      const blob = new Blob(['CV01', salt, iv, encrypted]);
      if (!modal.open || !ui.isConnected) return;
      saveFile(blob, 'application/octet-stream', 'CartoVena_' + obj.info.date + '.cartovena');
    }
    modal.close();
    modal.innerHTML = '';
  } catch {
    b.disabled = false;
    ui.textContent = open
      ? t('Contraseña incorrecta o archivo no válido.', 'Wrong password or invalid file.')
      : t(
          'No se pudo cifrar el estudio. Verifica los datos.',
          'Could not encrypt this exam. Check the fields.',
        );
  }
}
