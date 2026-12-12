// Coordenadas en proyección anterior y posterior del MID. El MII invierte la anatomía, nunca el texto.
const frontSkin =
  'M-53 40 C-68 95 -52 155 -45 200 S-37 234 -36 257 Q-39 277 -34 290 C-31 309 -41 321 -31 357 S-16 414 -15 449 Q-21 462 -14 471 C-15 488 -29 502 -23 511 Q-21 516 -16 514 Q-14 521 -7 518 Q-4 524 3 520 Q10 526 15 519 C25 528 32 517 28 505 C26 492 17 482 19 467 Q23 457 19 449 C18 416 41 374 41 338 C40 308 29 302 35 277 Q40 263 34 245 C35 218 51 203 50 177 C52 150 61 86 55 40';
const backSkin =
  'M-54 40 C-57 107 -48 152 -47 174 S-30 227 -32 251 Q-38 268 -33 284 C-29 307 -46 317 -38 358 C-30 391 -18 416 -17 449 Q-22 462 -18 471 C-18 491 -30 497 -21 506 Q-16 510 -11 507 C-9 526 16 524 17 509 Q31 511 24 497 Q17 484 18 470 C25 462 18 458 19 445 C20 418 34 385 39 347 C43 323 33 301 36 282 Q41 265 35 250 C33 222 44 185 50 154 C56 112 66 73 55 40';
const frontPaths = [
  ['fc', 'M10 44 Q8 73 5 102', 5.3],
  ['fp', 'M5 102 Q-22 120 -26 151 T-29 194 M-23 137 Q-35 140 -39 161 M-27 167 L-13 185', 2.6],
  ['f', 'M5 102 C-5 149 -6 201 5 230 L6 248', 4.4],
  ['po', 'M6 248 Q10 270 3 297', 3.6],
  ['sf', 'M8 75 C19 76 29 78 32 88', 3.9],
  ['ep', 'M23 79 Q28 58 22 48', 1.8],
  ['ci', 'M19 78 Q-7 58 -36 60', 1.7],
  ['pu', 'M27 81 Q42 80 49 67', 1.9],
  ['a', 'M31 85 C-3 116 -16 144 -14 177 Q-11 195 -22 215', 2.4],
  ['m', 'M32 88 C41 136 30 157 33 187 S25 218 26 244', 3.6],
  ['k', 'M26 244 C20 263 31 275 25 300', 3.4],
  ['l', 'M25 300 Q33 335 25 367 C21 397 11 435 12 463 Q16 486 22 494 Q5 486 -14 497', 3.1],
  ['ta', 'M3 296 C-19 326 -11 379 -6 403 L-3 457 Q-2 480 -8 490', 2.6],
  ['tp', 'M3 296 Q12 320 10 349 C9 382 2 412 5 455', 2.6],
  ['pe', 'M4 304 C-8 324 0 351 -3 379 L-9 427', 1.6],
  ['p', 'M9 356 L26 350 M6 407 L17 401 M5 432 L12 426', 2.3],
];
const backPaths = [
  ['m', 'M-35 78 Q-45 140 -30 181 T-24 245', 2.4],
  ['k', 'M-24 245 Q-29 274 -23 299', 2.2],
  ['l', 'M-23 299 Q-32 350 -20 389 T-14 449', 2],
  ['ap', 'M-36 104 Q-26 135 -21 161 T-22 232', 2.4],
  ['g', 'M-36 129 C-19 132 1 152 6 177 Q10 190 11 208', 2.9, '5 4'],
  ['ex', 'M11 208 Q19 244 9 281', 2.8, '5 4'],
  ['f', 'M-8 154 C-15 190 -5 212 -6 240', 3.8],
  ['po', 'M-6 240 Q-12 281 -4 307 L0 320', 4.6],
  ['sp', 'M-9 269 Q6 264 9 281', 3.5],
  ['gm', 'M-6 291 C-30 314 -23 346 -14 368 M-20 318 L-10 343 M-21 331 L-30 345', 2.6],
  ['gl', 'M-3 308 C21 296 29 332 23 359 M21 318 L15 340 M25 330 L33 346', 2.6],
  ['tp', 'M0 320 C-13 355 -9 401 -9 449 L-13 464', 2.4],
  ['pe', 'M0 320 Q18 336 15 380 L11 451', 2.5],
  ['so', 'M-9 358 Q-18 368 -7 392 M-8 368 Q-1 365 3 378 M15 363 Q5 373 7 397', 2.6],
  ['s', 'M9 281 C3 313 4 326 5 348 S0 403 4 423 Q5 451 14 463 L15 485', 3.5],
];
const meshA =
  'M9 58 Q-6 58 -18 42 M-27 154 Q-32 125 -43 119 T-52 88 M-42 121 Q-43 109 -36 106 M-28 167 Q-29 191 -16 209 T-22 233 M-26 164 Q-19 153 -26 139 M-19 123 Q-4 99 -8 82 L-21 68 M-8 82 Q-18 87 -25 105 M34 101 Q39 130 47 133 M33 157 Q21 171 13 182 T3 214 M20 173 Q13 148 17 126 M-12 161 Q-2 149 -2 142 M27 240 Q21 215 10 208 M-2 196 Q-19 222 -9 237 T-12 261 T-8 285 L3 301 M-12 261 Q-28 257 -29 239 M23 263 Q17 251 -3 252 L-18 244 M25 284 Q16 276 12 285 T-9 294 M-10 330 Q-23 326 -28 304 M-10 349 Q-25 368 -15 393 M28 328 Q21 309 11 310 M25 357 Q22 374 11 391 M-5 396 Q-14 419 -7 438 M-2 463 L-13 494 L-17 507 M0 475 Q8 485 5 513 M12 489 L20 511 M0 492 L-5 510 M-20 75 Q-42 85 -46 97 M-42 173 Q-32 183 -25 199 M37 166 Q26 195 31 207 M-15 280 Q-28 289 -23 307 M15 369 Q21 343 33 338 M5 420 Q-4 437 2 456';
const meshB =
  'M-35 100 Q-4 86 -16 55 M-16 55 Q-28 68 -35 57 M-15 72 Q6 81 13 112 T28 155 Q40 174 32 188 M21 138 Q40 113 40 95 M-13 166 Q4 144 -3 129 M-26 168 Q-30 186 -15 214 L-22 241 M13 224 Q20 201 30 195 M-9 243 Q8 247 22 239 M-9 261 Q-21 248 -27 266 M6 276 Q26 258 26 285 T31 305 M-5 281 Q-16 295 -24 288 M4 327 Q-3 312 -17 335 M24 352 Q31 365 18 388 M-16 367 Q-23 373 -15 399 T-9 447 M4 412 Q14 391 23 383 M4 434 Q-4 450 -8 474 M12 458 Q5 481 -11 491 M-7 239 Q-12 228 -5 219 M-28 110 Q-16 101 -12 97 M4 184 Q20 160 19 153 M-22 316 Q-16 306 -11 310 M-8 388 Q-16 398 -18 415 M13 370 Q24 374 23 382';
const labelA = [
  ['fc', 'Femoral común', 9.3, 54, 53],
  ['sf', 'Unión safenofemoral', 24.6, 79, 95],
  ['fp', 'Femoral profunda', -24.3, 142, 138],
  ['a', 'Safena anterior', -14, 167, 181],
  ['f', 'Femoral', -0.3, 209, 224],
  ['m', 'Magna · muslo', 26.2, 235, 267],
  ['k', 'Magna · rodilla', 27, 285, 310],
  ['ta', 'Tibiales anteriores', -10, 332, 353],
  ['p', 'Perforantes', 20, 352, 396],
  ['tp', 'Tibiales posteriores', 5, 413, 439],
  ['l', 'Magna · pierna', 12, 453, 482],
];
const labelB = [
  ['ap', 'Accesoria posterior', -26.5, 137, 95],
  ['g', 'Giacomini', 6.6, 179, 138],
  ['ex', 'Extensión craneal', 12, 211, 181],
  ['po', 'Poplítea', -7, 248, 224],
  ['sp', 'Unión safenopoplítea', 6, 273, 267],
  ['gm', 'Gemelares mediales', -20.3, 315, 310],
  ['gl', 'Gemelares laterales', 24.8, 338, 353],
  ['so', 'Sóleas', 8, 375, 396],
  ['s', 'Safena menor', 3.1, 417, 439],
  ['pe', 'Peroneas', 12, 440, 482],
];
// These tributaries and valves have dedicated callouts in the enlarged view.
const detailOnly = ['ep', 'pu', 'ci', 'tm', 'pm', 'ts', 'ps'];
function annotation(d = {}) {
  const values = [d.mm && 'Ø ' + measure(d.mm, 'mm'), measure(d.sec, 's')].filter(Boolean);
  if (!values.length) return d.throm === 'Presente' ? tr('Trombosis') : tr(d.val || '');
  return values.join(' · ');
}
function drawing(leg, data, unions = false) {
  const key = leg + (unions ? 'u' : 'a'),
    m = leg === 'D' ? 1 : -1;
  const color = (id) => palette[state(data[leg][id])];
  function label(id, name, x, cy, anchor, wide = false) {
    const d = data[leg][id] || {},
      status = state(d);
    const colorText = status === 'empty' ? '#415471' : status === 'other' ? '#935b0b' : color(id);
    const note = annotation(d);
    const lines =
      !wide && name.length > 15 && name.includes(' ')
        ? [name.slice(0, name.lastIndexOf(' ')), name.slice(name.lastIndexOf(' ') + 1)]
        : [name];
    const y = cy + 4 - (lines.length - 1) * 6.5 - (note ? 6.5 : 0);
    const width = wide ? 168 : 116;
    const sized = (s, pt) => Math.min(pt, width / (0.56 * s.length)).toFixed(1);
    const title = tr(byId[id].name) + ' · ' + details({ ...d, note: '' });
    const names = lines
      .map(
        (l, i) => `<tspan x="${x}" y="${y + i * 13}" font-size="${sized(l, wide ? 13 : 12.1)}">${l}</tspan>`,
      )
      .join('');
    const values = note
      ? `<tspan data-measure="${id}" x="${x}" y="${y + lines.length * 13}" font-size="${sized(note, 11.8)}" font-weight="650">${note}</tspan>`
      : '';
    return `<title>${title}</title><text x="${x}" y="${y}" data-status="${status}" text-anchor="${anchor}" fill="${colorText}" font-weight="500">${names}${values}</text>`;
  }
  const defs = `<defs><linearGradient id="skin${key}"><stop stop-color="#bfcfe0"/><stop offset=".14" stop-color="#e0e9f4"/><stop offset=".31" stop-color="#eff4fa"/><stop offset=".58" stop-color="#f8fbff"/><stop offset=".79" stop-color="#e8eff7"/><stop offset="1" stop-color="#c1d1e4"/></linearGradient><linearGradient id="fade${key}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient></defs>`;
  function channel([id, path, w, dash = '']) {
    const d = data[leg][id] || {};
    const c =
        d.val === 'Competente'
          ? palette.good
          : d.val === 'Incompetente'
            ? palette.bad
            : state(d) === 'other'
              ? palette.empty
              : color(id),
      active = c !== palette.empty,
      size = w + (active ? 1.25 : 0);
    return `<g data-v="${id}" fill="none" stroke-linecap="round" stroke-linejoin="round"><title>${tr(byId[id].name)} · ${details({ ...data[leg][id], note: '' })}</title><path stroke="transparent" stroke-width="${Math.max(w, 10)}" d="${path}"/><path d="${path}" stroke="${c}" stroke-opacity=".14" stroke-width="${size + 2}" stroke-dasharray="${dash || 'none'}"/><path stroke="${c}" stroke-width="${size}" d="${path}" stroke-dasharray="${dash || 'none'}"/><path d="${path}" stroke="white" stroke-opacity=".24" stroke-width="${size * 0.26}" transform="translate(-.6)" stroke-dasharray="${dash || 'none'}"/></g>`;
  }
  function view(back) {
    let x = back ? 392 : 198,
      dir = back ? 1 : -1;
    let muscle = back
      ? 'M-42 52 Q-31 107 -25 168 T-14 238 Q-10 167 -20 122 M44 54 Q23 111 27 166 T17 238 Q36 185 44 54 M-26 303 Q-44 346 -7 405 Q-2 320 -26 303 M26 298 Q-1 327 13 394 Q43 356 26 298 M-9 418 Q4 499 -12 484 L0 507 Q12 483 10 423'
      : 'M-46 55 Q-60 131 -27 228 Q-14 249 -26 181 T-46 55 M43 104 Q44 192 22 232 Q16 251 14 224 M-24 299 Q-37 336 -14 398 L-12 335 M28 301 Q46 336 19 403 L12 343 M-24 253 Q1 235 25 257 Q7 247 -24 253 M-22 269 Q1 299 19 273 Q-3 308 -22 269';
    let contours = back
      ? 'M-50 67 Q-4 93 47 58 M-24 258 Q-1 263 25 253 M-20 273 Q4 262 24 269 M-21 236 Q-8 246 -5 270 M25 215 Q18 258 -10 281 M-19 308 Q-6 293 0 329 Q4 295 22 302 M-12 389 Q0 408 -6 460 M12 395 Q3 438 9 467 M-12 485 Q4 479 16 485'
      : 'M-33 86 C-5 133 -12 219 8 235 M-35 184 Q-28 230 -18 249 M-19 260 Q-18 239 12 251 C32 275 -2 304 -17 278 Q-21 268 -19 260 M19 280 L11 298 M4 309 Q-3 385 -2 450 M-14 457 L-8 467 M13 463 L7 471 M13 507 L15 518 M3 509 L3 520 M-6 510 L-7 518 M-14 507 L-16 514';
    let labels = (back ? labelB : labelA)
      .map(([id, txt, px, y, ly]) => {
        let cx = x + m * px,
          el = x + dir * 71;
        return `<g data-v="${id}"><path d="M${cx} ${y} L${el - dir * 12} ${ly} H${el}" stroke="#98a5b4" fill="none" stroke-width=".95"/><circle cx="${cx}" cy="${y}" r="4.3" stroke="white" stroke-width="1.8" fill="${color(id)}"/>${label(id, tr(txt), el + dir * 6, ly, back ? 'start' : 'end')}</g>`;
      })
      .join('');
    return `<text x="${x}" y="22" text-anchor="middle" fill="#62758e" font-size="12.8" font-weight="600">${tr(back ? 'Vista posterior' : 'Vista anterior')}</text><g transform="translate(${x}) scale(${m} 1)"><path d="${back ? backSkin : frontSkin}" fill="url(#skin${key})" stroke="#adbed2" stroke-width="1.2"/><path d="${muscle}" fill="#b4c7df" opacity=".27"/><path d="${contours}" fill="none" stroke-width="1.1" stroke="#b7c9dc" opacity=".82"/><path d="${back ? meshB : meshA}" fill="none" stroke-width="1.25" stroke="#bec4cc" opacity=".78"/>${(back ? backPaths : frontPaths).map(channel).join('')}<rect x="-67" y="38" width="134" height="22" fill="url(#fade${key})"/></g>${labels}`;
  }
  function junction(back) {
    const paths = back
      ? [
          ['po', 'M0 32 V224', 12],
          ['sp', 'M0 93 C55 91 91 106 91 146', 9],
          ['ex', 'M87 123 Q90 62 119 35', 5, '6 5'],
          ['s', 'M91 146 L91 224', 8],
        ]
      : [
          ['fc', 'M0 32 V224', 12],
          ['sf', 'M0 93 C70 91 91 98 91 146', 9],
          ['ep', 'M48 93 L68 39', 5],
          ['ci', 'M55 94 Q14 60 -49 52', 4],
          ['pu', 'M73 101 L131 74', 5],
          ['m', 'M91 146 L91 224', 8],
        ];
    const names = back
      ? [
          ['po', 'Poplítea', 0, 183, -64, 187],
          ['sp', 'Unión safenopoplítea', 18, 93, -64, 73],
          ['ex', 'Extensión craneal', 106, 50, 154, 53],
          ['s', 'Safena menor', 91, 211, 154, 212],
        ]
      : [
          ['fc', 'Femoral común', 0, 183, -64, 187],
          ['sf', 'Unión safenofemoral', 17, 93, -64, 104],
          ['ep', 'Epigástrica', 66, 44, 154, 38],
          ['pu', 'Pudenda externa', 114, 81, 154, 79],
          ['ci', 'Circunfleja ilíaca', -43, 53, -64, 53],
          ['m', 'Safena magna', 91, 211, 154, 212],
        ];
    const valve = (id, cx, cy, angle) =>
      `<g data-v="${id}"><circle cx="${cx}" cy="${cy}" r="11" fill="white" stroke="${color(id)}" stroke-width="2"/><path d="M-6 -5 L0 3 L6 -5" fill="none" stroke-width="3" stroke="${color(id)}" transform="translate(${cx} ${cy}) rotate(${angle})"/></g>`;
    names.push(
      [back ? 'ts' : 'tm', 'Válvula terminal', 29, 93, -64, 137],
      [back ? 'ps' : 'pm', 'Válvula preterminal', 91, 163, 154, 162],
    );
    return `<g transform="translate(250 ${back ? 287 : 15})"><text x="45" y="10" text-anchor="middle" fill="#2a4664" font-size="15" font-weight="600">${tr(back ? 'Hueco poplíteo · USP' : 'Ingle · USF')}</text><g transform="translate(${m === 1 ? 0 : 90}) scale(${m} 1)">${paths.map(channel).join('')}${valve(back ? 'ts' : 'tm', 29, 93, 90)}${valve(back ? 'ps' : 'pm', 91, 163, 180)}</g>${names
      .map(([id, n, x, y, xx, yy]) => {
        const nx = m === 1 ? xx : 90 - xx;
        return `<g data-v="${id}"><path d="M${m === 1 ? x : 90 - x} ${y}L${nx} ${yy}" stroke="#91a5bc"/>${label(id, tr(n), nx + (nx < 0 ? -7 : 7), yy, nx < 0 ? 'end' : 'start', true)}</g>`;
      })
      .join('')}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" data-side="${leg}" viewBox="0 0 590 540" font-family="Inter,Arial,sans-serif" class="anatomy" role="img" aria-label="${t('Esquema venoso', 'Venous diagram')} ${localLeg(leg)}">${defs}${unions ? junction(false) + junction(true) : view(false) + view(true)}<g id="ink${leg}" pointer-events="none">${data.strokes[
    leg
  ]
    .filter((a) => a.u === unions)
    .map((a) => ink(a))
    .join('')}</g></svg>`;
}
function ink(a) {
  return `<path d="${a.path}" stroke="${a.color}" stroke-width="3.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}
async function picture(l, obj, unions = false) {
  const source = drawing(l, obj, unions).replace('viewBox=', 'width="1770" height="1620" viewBox=');
  const im = new Image();
  await new Promise((ok, fail) => {
    im.onload = ok;
    im.onerror = fail;
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
  });
  const canvas = document.createElement('canvas');
  canvas.width = 1770;
  canvas.height = 1620;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 1770, 1620);
  ctx.drawImage(im, 0, 0, 1770, 1620);
  return canvas;
}
