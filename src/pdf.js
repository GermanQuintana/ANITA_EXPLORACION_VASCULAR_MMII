const titleStudy = () =>
  t('Eco-Doppler venoso de miembros inferiores', 'Lower limb venous duplex ultrasound');
const unitText = (info) => tr(info.unit);
async function createPDF(o, ls, unresolved, reviewed) {
  const { PDFDocument, rgb } = PDFLib,
    doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [reg, bold] = await Promise.all(
    fonts.map((s) => doc.embedFont(s, { subset: true, features: { liga: false, clig: false, kern: false } })),
  );
  doc.setTitle(titleStudy());
  doc.setCreator('CartoVena');
  doc.setProducer('CartoVena');
  const W = 595.28,
    H = 841.89,
    M = 34,
    U = W - M * 2,
    B = 792;
  const ink = '#192b43',
    sub = '#51677f',
    blue = '#1f59c4',
    paper = '#ffffff',
    rule = '#dfe6f0',
    tint = '#eef4fe';
  const color = (c) =>
    rgb(
      ...c
        .slice(1)
        .match(/../g)
        .map((x) => parseInt(x, 16) / 255),
    );
  let page, y;
  const width = (str, size, font = reg) => font.widthOfTextAtSize(str, size);
  const txt = (s, x, top, size = 9, font = reg, c = ink) =>
    page.drawText(String(s), { x, y: H - top - size, font, size, color: color(c) });
  const box = (x, top, w, h, c) =>
    page.drawRectangle({ x, y: H - top - h, width: w, height: h, color: color(c) });
  const line = (top) => box(M, top, U, 0.55, rule);
  const right = (s, top, sz = 9, font = reg, c = sub) => txt(s, W - M - width(s, sz, font), top, sz, font, c);
  function wrap(value, limit, size = 9, font = reg) {
    let lines = [];
    for (let par of String(value)
      .normalize('NFC')
      .replace(/[\x00-\x09\x0B-\x1F]/g, ' ')
      .split('\n')) {
      let cur = '';
      for (let word of par.trim().split(/\s+/)) {
        if (cur && width(cur + ' ' + word, size, font) > limit - 2) {
          lines.push(cur);
          cur = '';
        }
        if (width(word, size, font) > limit - 2) {
          for (let ch of word) {
            if (width(cur + ch, size, font) > limit - 2) {
              lines.push(cur);
              cur = '';
            }
            cur += ch;
          }
        } else cur += (cur ? ' ' : '') + word;
      }
      lines.push(cur);
    }
    return lines;
  }
  // Keep anatomical names and each finding together whenever they fit a column.
  function phrases(value, separator, max, size) {
    const lines = [];
    let current = '';
    for (const part of value.split(separator)) {
      const next = current ? current + separator + part : part;
      if (width(next, size) > max - 2 && current) {
        lines.push(current + (separator === ', ' ? ',' : ''));
        current = '';
      }
      if (width(part, size) > max - 2) lines.push(...wrap(part, max, size));
      else current = current ? next : part;
    }
    if (current) lines.push(current);
    return lines;
  }
  function rows(lines, x, top, size = 9, font = reg, c = ink, lead = 12) {
    lines.forEach((s, i) => txt(s, x, top + lead * i, size, font, c));
  }
  function start(title) {
    page = doc.addPage([W, H]);
    txt('CartoVena', M, 25, 15, bold, blue);
    right(
      (o.demo
        ? t('CASO FICTICIO', 'FICTIONAL CASE')
        : reviewed && !unresolved
          ? t('INFORME REVISADO', 'REVIEWED REPORT')
          : t('BORRADOR PARA REVISIÓN', 'DRAFT FOR REVIEW')) +
        '   /   ' +
        dateLabel(o.info.date),
      29,
      8,
      bold,
      blue,
    );
    line(51);
    txt(title, M, 61, 15, bold);
    y = 86;
    const head = [
      t('Paciente', 'Patient') + ' · ' + (o.info.name || t('Sin identificar', 'Unidentified')),
      t('Historia', 'Record') + ' · ' + (o.info.record || '—'),
      o.info.birth && t('Nacimiento', 'Born') + ' · ' + dateLabel(o.info.birth),
    ]
      .filter(Boolean)
      .join('     /     ');
    const hl = wrap(head, U - 18, 8.6, bold);
    box(M, y, U, hl.length * 11 + 11, tint);
    rows(hl, M + 9, y + 5, 8.6, bold, ink, 11);
    y += hl.length * 11 + 21;
  }
  function need(n) {
    if (y + n > B) start(t('Resumen · Continuación', 'Summary · Continued'));
  }
  function paragraph(label, value) {
    if (!value) return;
    let lines = wrap(value, U, 9.5);
    while (lines.length) {
      need(23 + Math.min(3, lines.length) * 13);
      txt(label, M, y, 9.5, bold, blue);
      y += 15;
      let n = Math.floor((B - y - 5) / 13);
      if (lines.length === n + 1 && n > 1) n--;
      let block = lines.splice(0, n);
      rows(block, M, y, 9.5, reg, ink, 13);
      y += block.length * 13 + 9;
      if (lines.length) start(t('Resumen · Continuación', 'Summary · Continued'));
    }
  }
  start(titleStudy());
  const p = o.info;
  const info = [
    unitText(p),
    p.doctor && t('Profesional', 'Clinician') + ' · ' + p.doctor,
    p.position && t('Posición', 'Position') + ' · ' + tr(p.position),
  ]
    .filter(Boolean)
    .join('     /     ');
  if (info) {
    let h = wrap(info, U, 9);
    rows(h, M, y, 9, reg, sub);
    y += h.length * 12 + 9;
  }
  if (unresolved)
    paragraph(
      t('Pendiente de revisión', 'Review required'),
      t(
        'Hay fragmentos sin validar que no se han incorporado al informe.',
        'Unverified phrases have been excluded from this report.',
      ),
    );
  paragraph(t('Motivo de exploración', 'Indication'), p.reason);
  paragraph(t('Conclusión clínica', 'Clinical impression'), o.conclusion);
  for (let l of ls) {
    let entries = Object.entries(summary(o, l));
    const n = filled(o, l).length;
    const needed = entries.reduce((n, [k, v]) => n + phrases(v, ', ', U - 124, 8.9).length * 12 + 6, 47);
    need(needed);
    box(M, y, U, 21, tint);
    txt(tr(sides[l]) + ' · ' + localLeg(l), M + 8, y + 4, 10, bold, blue);
    const cnt = n + ' / ' + dict.length + ' ' + t('estructuras con datos', 'structures with findings');
    txt(cnt, W - M - 8 - width(cnt, 8.5, bold), y + 5, 8.5, bold, sub);
    y += 27;
    if (!entries.length) {
      txt(
        t(
          'Consulta los datos registrados en la tabla de este miembro.',
          'See this limb’s table for recorded findings.',
        ),
        M,
        y,
        9,
        reg,
        sub,
      );
      y += 17;
    }
    for (const [k, val] of entries) {
      const lines = phrases(val, ', ', U - 124, 8.9);
      need(lines.length * 12 + 7);
      txt(
        k,
        M,
        y,
        8.7,
        bold,
        k === tr('Incompetentes')
          ? palette.bad
          : k === tr('Competentes')
            ? palette.good
            : k === tr('Trombosis')
              ? palette.clot
              : sub,
      );
      rows(lines, M + 121, y, 8.9);
      y += lines.length * 12 + 6;
    }
    y += 6;
  }
  paragraph(t('Observaciones', 'Notes'), o.notes);
  for (let l of ls)
    for (let v of dict) if (o[l][v.id]?.note) paragraph(localLeg(l) + ' · ' + tr(v.name), o[l][v.id].note);
  // Keep the two legs side by side. Include valve details even in bilateral exams.
  const images = ls.map((l) => [l, false]);
  if (
    ls.length === 1 ||
    ls.some((l) => o.strokes[l].some((a) => a.u) || detailOnly.some((id) => state(o[l][id]) !== 'empty'))
  ) {
    images.push(...ls.map((l) => [l, true]));
  }
  function pdfLegend() {
    let x = M + 5;
    for (let [k, label] of Object.entries(legend)) {
      page.drawCircle({ x, y: H - y - 6, size: 3.3, color: color(palette[k]) });
      txt(tr(label), x + 8, y, 8.2, reg, sub);
      x += width(tr(label), 8.2) + 33;
    }
    y += 18;
  }
  for (let i = 0; i < images.length; i += 2) {
    let pair = images.slice(i, i + 2),
      w = pair.length > 1 ? (U - 8) / 2 : 345,
      h = (w * 540) / 590;
    if (y + h + 65 > B)
      start(
        pair[0][1]
          ? t('Uniones y válvulas', 'Junctions and valves')
          : t('Cartografía venosa', 'Venous mapping'),
      );
    for (let j = 0; j < pair.length; j++) {
      const [l, u] = pair[j],
        canvas = await picture(l, o, u);
      const img = await doc.embedPng(canvas.toDataURL('image/png'));
      const x = pair.length > 1 ? M + j * (w + 8) : (W - w) / 2;
      const title = localLeg(l) + ' · ' + (u ? t('Uniones', 'Junctions') : t('Mapa venoso', 'Venous map'));
      txt(title, x + (w - width(title, 9, bold)) / 2, y, 9, bold, blue);
      page.drawImage(img, { x, y: H - y - h - 17, width: w, height: h });
    }
    y += h + 24;
    pdfLegend();
    txt(
      t(
        'Esquema orientativo. Los trazos libres son anotaciones del explorador.',
        'Schematic views. Freehand marks are examiner annotations.',
      ),
      M,
      y,
      8.4,
      reg,
      sub,
    );
    y += 22;
  }
  const xs = [M + 6, M + 141, M + 210, M + 257, M + 304],
    ws = [130, 65, 43, 43, U - 310];
  function tableHead(l, more = false) {
    start(
      tr(sides[l]) +
        ' · ' +
        localLeg(l) +
        '   /   ' +
        t('Registro por estructura', 'Findings by structure') +
        (more ? t(' (continuación)', ' (continued)') : ''),
    );
    box(M, y, U, 21, '#23446e');
    [
      t('Estructura', 'Structure'),
      t('Competencia', 'Competence'),
      t('Ø mm', 'Ø mm'),
      t('Refl. s', 'Refl. s'),
      t('Otros hallazgos y maniobra', 'Other findings and maneuver'),
    ].forEach((v, i) => txt(v, xs[i], y + 5, 8.4, bold, paper));
    y += 21;
  }
  function group(ri) {
    box(M, y, U, 17, tint);
    txt(tr(regions[ri]), M + 6, y + 3, 8.5, bold, blue);
    y += 17;
  }
  for (let l of ls) {
    tableHead(l);
    for (let r = 0; r < regions.length; r++) {
      const data = dict
        .filter((v) => v.r === r)
        .map((v) => {
          const d = o[l][v.id] || {},
            status = state(d),
            other = details({ ...d, val: '' }, false);
          const cells = [
            tr(v.name),
            tr(d.val || 'Sin valorar'),
            num(d.mm) || '—',
            num(d.sec) || '—',
            other === tr('Sin valorar') ? '—' : other,
          ];
          const lines = cells.map((c, i) =>
            i === 4 ? phrases(c, ' · ', ws[i], 8.3) : wrap(c, ws[i], 8.3, i === 1 && d.val ? bold : reg),
          );
          return { lines, status, h: Math.max(...lines.map((a) => a.length)) * 10.7 + 6.6, d };
        });
      const total = data.reduce((sum, z) => sum + z.h, 17);
      if (y + total > B && total < 500) tableHead(l, true);
      group(r);
      for (let z of data) {
        if (y + z.h > B) {
          tableHead(l, true);
          group(r);
        }
        const { lines: cells, d, h, status } = z;
        if (status !== 'empty') box(M, y, 2, h, palette[status]);
        cells.forEach((lines, i) =>
          rows(
            lines,
            xs[i],
            y + 3.1,
            8.3,
            i === 1 && d.val ? bold : reg,
            i === 1 && d.val
              ? d.val === 'Competente'
                ? palette.good
                : d.val === 'Incompetente'
                  ? palette.bad
                  : ink
              : i === 1 || lines[0] === '—'
                ? sub
                : ink,
            10.7,
          ),
        );
        y += h;
        line(y);
      }
    }
    if (y + 24 < B)
      txt(
        t(
          'Ø = diámetro. Refl. = tiempo de reflujo. El guion indica un dato sin registrar.',
          'Ø = diameter. Refl. = reflux duration. A dash indicates missing data.',
        ),
        M,
        y + 9,
        8.1,
        reg,
        sub,
      );
  }
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    page = p;
    line(803);
    txt(
      t('Uso clínico sujeto a revisión profesional', 'Clinical use subject to professional review') +
        '   /   CartoVena',
      M,
      812,
      8,
      reg,
      sub,
    );
    right(t('Página ', 'Page ') + (i + 1) + ' / ' + pages.length, 812, 8, bold);
  });
  return doc.save();
}
function saveFile(bytes, mime, name, share = false) {
  if (native) {
    let reader = new FileReader();
    reader.onload = () =>
      native.postMessage({
        action: share ? 'share' : 'save',
        file: name,
        content: reader.result.split(',')[1],
      });
    reader.readAsDataURL(new Blob([bytes], { type: mime }));
    return;
  }
  const file = new File([bytes], name, { type: mime });
  if (share && navigator.canShare?.({ files: [file] })) {
    window.shareFile = file;
    popup(
      t('Compartir informe', 'Share report'),
      '<p>' +
        t(
          'Verifica el destinatario y selecciona un canal autorizado.',
          'Check the recipient and select an authorized channel.',
        ) +
        '</p>',
      btn('doShare', t('Compartir PDF', 'Share PDF'), 'share-2', 'btn primary'),
    );
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  toast(
    share
      ? t(
          'Compartir no está disponible. Se ha descargado el PDF.',
          'Sharing unavailable. PDF downloaded instead.',
        )
      : t('Archivo generado', 'File created'),
  );
}
async function exportPDF(share = false, voice = false, force = false) {
  if (busy) return;
  if ((pending.length || manual.trim() || partial) && !force) {
    if (voice) {
      report = true;
      expanded = false;
      render();
      toast(
        t('Revisa los fragmentos pendientes antes de exportar.', 'Review pending phrases before exporting.'),
      );
      return;
    }
    popup(
      t('Revisar antes de exportar', 'Review before export'),
      '<p>' +
        t(
          'Hay dictado o texto sin revisar. Solo se incluirán los campos registrados y se indicará que quedan fragmentos pendientes.',
          'Some dictated or typed text is unverified. Only recorded fields will be included, with a pending review notice.',
        ) +
        '</p>',
      btn(pending.length ? 'pending' : 'close', t('Revisar', 'Review')) +
        btn(
          'force:' + (share ? 'share' : 'pdf'),
          t('Exportar borrador', 'Export draft'),
          'file-down',
          'btn primary',
        ),
    );
    return;
  }
  busy = true;
  const snapshot = JSON.parse(JSON.stringify(obj)),
    ls = usedLegs(snapshot);
  try {
    const b = await createPDF(snapshot, ls, force, approved());
    saveFile(
      b,
      'application/pdf',
      'CartoVena_' + snapshot.info.date + '_' + ls.map(localLeg).join('-') + '.pdf',
      share,
    );
  } catch (e) {
    console.error(e);
    popup(t('No se pudo generar el PDF', 'PDF export failed'), '<p>' + esc(e.message) + '</p>');
  } finally {
    busy = false;
  }
}
async function exportMaps() {
  const ls = legs(active),
    c = document.createElement('canvas');
  c.width = 1770 * ls.length;
  c.height = 1730;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i],
      img = await picture(l, obj, unions);
    ctx.fillStyle = '#1351ad';
    ctx.font = 'bold 40px Arial';
    ctx.fillText('CartoVena  /  ' + tr(sides[l]) + '  ·  ' + localLeg(l), 1770 * i + 50, 72);
    ctx.drawImage(img, 1770 * i, 100);
  }
  c.toBlob((b) => saveFile(b, 'image/png', 'CartoVena_' + ls.map(localLeg).join('-') + '.png'));
}
async function copyReport() {
  const p = obj.info;
  const s = [
    obj.demo
      ? t('CASO FICTICIO', 'FICTIONAL CASE')
      : approved()
        ? ''
        : t('BORRADOR PARA REVISIÓN', 'DRAFT FOR REVIEW'),
    titleStudy(),
    [
      p.name,
      p.record,
      dateLabel(p.date),
      p.birth && dateLabel(p.birth),
      unitText(p),
      p.doctor,
      tr(p.position),
      p.reason,
    ]
      .filter(Boolean)
      .join(' · '),
    ...usedLegs().flatMap((l) => [
      '\n' + localLeg(l),
      ...dict.map((v) => tr(v.name) + ' — ' + details(obj[l][v.id])),
    ]),
    obj.notes,
    obj.conclusion,
  ]
    .filter(Boolean)
    .join('\n');
  if (native) native.postMessage({ action: 'copy', text: s });
  else
    try {
      await navigator.clipboard.writeText(s);
    } catch {
      popup(t('Copia el texto', 'Copy text'), '<textarea rows="15" readonly>' + esc(s) + '</textarea>');
      return;
    }
  toast(t('Informe copiado', 'Report copied'));
}
