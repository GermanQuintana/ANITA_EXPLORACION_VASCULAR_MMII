import fs from 'node:fs';
const read = (p) => fs.readFileSync(p, 'utf8');
const b64 = (p) => fs.readFileSync(p).toString('base64');
const font = (w, ext) => b64('node_modules/@fontsource/inter/files/inter-latin-' + w + '-normal.' + ext);
const icons = {};
for (const name of 'audio-lines mic scan-line scan-eye layers-3 list-checks chevron-right chevron-down chevron-up user-round user-round-plus calendar-days notebook-pen pencil pencil-line clipboard-list clipboard-check check check-check x undo-2 redo-2 mouse-pointer-2 zoom-in zoom-out maximize-2 minimize-2 download image file-down plus file-text menu circle-help circle-question-mark circle-alert circle-check circle-x arrow-up arrow-right play pause square moon sun languages globe-2 share-2 more-horizontal more-vertical trash-2 copy settings-2 rotate-ccw shield-check lock-keyhole stethoscope clock-3 book-open external-link info keyboard list-restart flask-conical file-up folder-open save clipboard activity search eraser pen-line icons'.split(
  ' ',
)) {
  const p = 'node_modules/lucide-static/icons/' + name + '.svg';
  if (fs.existsSync(p))
    icons[name] = read(p)
      .slice(read(p).indexOf('<svg'))
      .replace(/\s+/g, ' ')
      .replace('stroke-width="2"', 'stroke-width="1.85"');
}
const css =
  [400, 500, 600, 700]
    .map(
      (w) =>
        '@font-face{font-family:Inter;font-weight:' +
        w +
        ';src:url(data:font/woff2;base64,' +
        font(w, 'woff2') +
        ') format("woff2");font-display:swap}',
    )
    .join('') + read('src/style.css');
const vendors = ['pdf-lib/dist/pdf-lib.min.js', '@pdf-lib/fontkit/dist/fontkit.umd.min.js']
  .map((x) => read('node_modules/' + x).replace(/\/\/# sourceMappingURL=.*/g, ''))
  .join('\n;\n');
const code =
  vendors +
  '\n;(()=>{"use strict"; const icons=' +
  JSON.stringify(icons) +
  ',fonts=' +
  JSON.stringify([font(400, 'woff'), font(600, 'woff')]) +
  ';\n' +
  ['model', 'lang', 'map', 'pdf', 'ui', 'voice', 'drafts', 'dialogs']
    .map((x) => read('src/' + x + '.js'))
    .join('\n') +
  '\nrender();})();';
const html = read('src/index.html')
  .replace('/*STYLE*/', () => css)
  .replace('/*CODE*/', () => code.replace(/<\/script/gi, '<\\/script'));
fs.writeFileSync('CartoVena.html', html);
fs.writeFileSync(
  'THIRD_PARTY.txt',
  [
    'lucide-static/LICENSE',
    '@fontsource/inter/LICENSE',
    'pdf-lib/LICENSE.md',
    '@pdf-lib/upng/LICENSE',
    '@pdf-lib/standard-fonts/LICENSE.md',
    'pako/LICENSE',
  ]
    .map((p) => p + '\n' + read('node_modules/' + p))
    .join('\n\n') + '\n\n@pdf-lib/fontkit • MIT license • https://github.com/Hopding/fontkit\n',
);
