const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict'),
  path = require('node:path');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const fs = require('node:fs');
    for (const dir of ['output/playwright', 'output/pdf', 'tmp/pdfs']) fs.mkdirSync(dir, { recursive: true });
    let page = await browser.newPage({ viewport: { width: 1366, height: 830 }, acceptDownloads: true });
    const issues = [];
    page.on('pageerror', (err) => {
      issues.push(String(err));
      console.log('pageerror', err);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.log('console', msg.text().slice(0, 200));
    });
    async function shot(n) {
      await page.waitForTimeout(240);
      await page.screenshot({ path: 'output/playwright/' + n + '.png', fullPage: true });
    }
    async function click(a) {
      await page
        .locator('[data-a="' + a + '"]:visible')
        .first()
        .click({ timeout: 2600 });
    }
    async function typed(s) {
      await click('freshText');
      await page.fill('#typed', s);
      await click('apply');
    }
    async function download(a, n) {
      let p = page.waitForEvent('download', { timeout: 14000 });
      await click(a);
      const file = await p;
      await file.saveAs(n);
      console.log('Saved', n);
    }
    async function start() {
      await page.goto('file://' + path.resolve('CartoVena.html'));
      await page.waitForSelector('#listen', { timeout: 3000 });
    }
    await start();
    await shot('inicio');
    const expectColor = async (id, color) => {
      const paths = page.locator('#map [data-v="' + id + '"][stroke-linejoin] path:nth-of-type(3)');
      const strokes = await paths.evaluateAll((els) => els.map((el) => el.getAttribute('stroke')));
      assert(strokes.length > 0 && strokes.every((x) => x === color), id + ' ' + JSON.stringify(strokes));
    };
    const resetCase = async () => {
      await click('new');
      if (await page.locator('dialog[open]').isVisible()) await click('replace:new');
    };
    const waitApplied = async () => {
      await page.waitForFunction(
        () => document.querySelector('#feedback .applied')?.innerText.includes('Mapa e informe'),
        null,
        { timeout: 3500 },
      );
    };
    assert.deepEqual(await page.locator('.legend span').allTextContents(), [
      'Pendiente de valoración',
      'Competente',
      'Incompetente',
      'Trombosis',
    ]);
    await expectColor('m', '#b2b9c3');
    const findings =
      'Femoral común derecha competente. Safena magna en el muslo incompetente, de seis milímetros. Poplítea con trombosis. Safena menor de 3,5 mm.';
    await page.fill('#typed', findings);
    await waitApplied();
    assert(await page.locator('#typed').evaluate((el) => document.activeElement === el));
    await expectColor('fc', '#155ee1');
    await expectColor('m', '#d52a3e');
    await expectColor('po', '#874cc8');
    await expectColor('k', '#b2b9c3');
    await expectColor('s', '#b2b9c3');
    await shot('dictado');
    await click('report');
    for (const [id, label] of [
      ['fc', 'Competente'],
      ['m', 'Incompetente · 6 mm'],
      ['po', 'Trombosis'],
      ['s', '3,5 mm'],
    ]) {
      assert((await page.locator('#report [data-a="edit:D:' + id + '"]').innerText()).includes(label), id);
    }
    await download('pdf', 'tmp/pdfs/auto.pdf');
    await resetCase();
    await page.fill('#typed', 'Poplítea izquierda competente.');
    await waitApplied();
    await expectColor('po', '#155ee1');
    await page.fill('#typed', 'Poplítea izquierda incompetente.');
    await waitApplied();
    await expectColor('po', '#d52a3e');
    await page.fill('#typed', 'Poplítea izquierda incompetente. Observaciones: prueba de edición.');
    await waitApplied();
    await page.fill('#typed', 'Poplítea izquierda incompetente. Observaciones: segunda edición.');
    await click('report'); // immediate navigation must finish the pending input
    assert.equal(await page.inputValue('#notes'), 'segunda edición');
    await click('freshText');
    await page.fill('#typed', 'Femoral común izquierda competente');
    await waitApplied();
    assert((await page.locator('#report [data-a="edit:I:fc"]').innerText()).includes('Competente'));
    await click('explore');
    await expectColor('fc', '#155ee1');
    await expectColor('po', '#d52a3e');
    await resetCase();
    await page.fill('#typed', 'Safena menor izquierda incompetente.');
    await click('clear');
    await page.waitForTimeout(1000);
    assert.equal(await page.locator('#protocol .count').innerText(), '0 / 28');
    await page.fill('#typed', 'Se observa posible trombosis en poplítea.');
    await click('report');
    assert((await page.locator('#report .unresolved').innerText()).includes('posible trombosis'));
    assert.equal(await page.locator('#report .count').innerText(), '0 / 28');
    await resetCase();
    await click('demo');
    await shot('bilateral');
    await download('pdf', 'output/pdf/CartoVena-ejemplo.pdf');
    await click('new');
    await click('replace:new');
    await click('lang');
    await click('theme');
    await shot('night');
    await typed(
      'Left. Great saphenous in the thigh incompetent, diameter 6.4 millimeters, reflux 2.1 seconds. Common femoral patent and compressible.',
    );
    assert.equal(await page.locator('.count:visible').first().textContent(), '2 / 28');
    await click('junction');
    await shot('junctions');
    await click('junction');
    await click('report');
    await page.fill('#conclusion', 'Test case. '.repeat(20));
    await shot('report');
    await download('pdf', 'tmp/pdfs/single.pdf');
    await click('more');
    await click('draft');
    await page.fill('#f-pass', 'example-passphrase-9');
    await page.fill('#f-again', 'example-passphrase-9');
    await download('encrypt', 'tmp/pdfs/demo.cartovena');
    await click('new');
    await click('replace:new');
    await click('more');
    await click('open');
    await page.setInputFiles('#draftfile', 'tmp/pdfs/demo.cartovena');
    await page.fill('#f-pass', 'wrong-passphrase');
    await click('decrypt');
    await page.getByText('Wrong password or invalid file.').waitFor({ timeout: 3000 });
    await page.fill('#f-pass', 'example-passphrase-9');
    await click('decrypt');
    await page.waitForSelector('#report:visible', { timeout: 3500 });
    assert((await page.locator('#report').innerText()).includes('6.4 mm'));
    await click('demo');
    await click('replace:demo');
    await download('pdf', 'output/pdf/CartoVena-example.pdf');
    await click('explore');
    await click('theme');
    await click('lang');
    await click('new');
    await click('replace:new');
    await click('patient');
    await page.fill('#f-record', 'ID0123456789'.repeat(6));
    await page.fill('#f-name', 'Ejemplo apellidos compuestos '.repeat(5));
    await page.fill(
      '#f-reason',
      'En la valoración de ambas extremidades inferiores durante esta exploración '.repeat(6),
    );
    await click('saveP');
    await typed(
      'Femoral común derecha incompetente, 12 mm, 1,8 segundos, Valsalva. Izquierda poplítea sin trombosis.',
    );
    await click('group:0');
    await click('edit:I:fc');
    await click('pick:0');
    await page.fill('#f-note', 'Texto descriptivo '.repeat(50));
    await page.fill('#f-mm', '11.2');
    await click('save:I:fc');
    await click('draw');
    await click('ink:red');
    let box = await page.locator('svg.anatomy').boundingBox();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.55);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.6, { steps: 10 });
    await page.mouse.up();
    await click('report');
    await page.fill(
      '#notes',
      ('Nota larga con medidas 17,3 mm y localización. '.repeat(8) + '\n').repeat(18),
    );
    await page.fill('#conclusion', 'Descripción_con_palabra_larga_'.repeat(33));
    await download('pdf', 'tmp/pdfs/long.pdf');
    await click('explore');
    await click('new');
    await click('replace:new');
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('movil');
    await click('side:B');
    await shot('movil-bilateral');
    await typed('Femoral común competente');
    await click('undo');
    assert.equal(await page.locator('.count:visible').first().textContent(), '0 / 56');
    await click('redo');
    await click('report');
    await shot('movil-informe');
    await click('explore');
    await click('cookies');
    assert((await page.locator('dialog').innerText()).includes('no instala cookies'));
    await click('close');
    assert.equal(issues.length, 0);
    await page.close({ runBeforeUnload: false });
    page = await browser.newPage({ viewport: { width: 1290, height: 850 } });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getUserMedia: async () => ({ getAudioTracks: () => [{ stop() {} }] }) },
        configurable: true,
      });
      class Mock {
        static async available() {
          return 'available';
        }
        get processLocally() {
          return true;
        }
        set processLocally(v) {
          if (!v) throw Error('remote');
        }
        start() {
          window.hear = (s, final = true) =>
            this.onresult({ resultIndex: 0, results: [{ isFinal: final, 0: { transcript: s } }] });
          window.endSpeech = () => this.onend?.();
        }
        stop() {
          this.onend?.();
        }
        abort() {}
      }
      Object.defineProperty(window, 'SpeechRecognition', { value: Mock, configurable: true });
    });
    await start();
    await click('mic');
    const hear = (text) => page.evaluate((s) => window.hear(s), text);
    await hear('Safena magna izquierda incompetente de cinco milímetros.');
    assert((await page.locator('#feedback').innerText()).includes('rodilla'));
    await expectColor('m', '#b2b9c3');
    await hear('En el muslo.');
    await expectColor('m', '#d52a3e');
    assert.equal(await page.locator('#feedback .warn').count(), 0);
    await hear('Y en la pierna competente.');
    await expectColor('l', '#155ee1');
    await hear('Poplítea competente');
    await hear('Poplítea con trombosis');
    await expectColor('po', '#874cc8');
    await page.evaluate(() => window.hear('Femoral común competente', false));
    await expectColor('fc', '#b2b9c3');
    await click('mic');
    await expectColor('fc', '#155ee1');
    await hear('Femoral común incompetente');
    await expectColor('fc', '#155ee1');
    await click('mic');
    await page.evaluate(() => {
      window.hear('Femoral profunda incompetente', false);
      window.endSpeech();
    });
    await expectColor('fp', '#d52a3e');
    await page.waitForTimeout(500);
    await page.evaluate(() => window.hear('Safena menor competente', false));
    await page.waitForTimeout(1850);
    await expectColor('s', '#155ee1');
    await resetCase();
    await click('mic');
    await hear(
      'Safena magna derecha en muslo incompetente de seis milímetros con reflujo de uno coma ocho segundos.',
    );
    await hear('Safena magna en pierna competente de cuatro milímetros.');
    assert.equal(await page.locator('[data-measure="m"]').textContent(), 'Ø 6 mm · 1,8 s');
    assert.equal(await page.locator('[data-measure="l"]').textContent(), 'Ø 4 mm');
    await hear('Válvula terminal de la safena magna incompetente, 1,2 segundos');
    assert.equal(await page.locator('[data-measure="tm"]').textContent(), '1,2 s');
    await hear('Ver mapa');
    assert(await page.locator('[data-measure="l"]').isVisible());
    await hear('deshacer');
    await hear('deshacer');
    await hear('deshacer');
    assert.equal(await page.locator('[data-measure]').count(), 0);
    for (let s of [
      'Derecha',
      'Femoral común permeable y competente.',
      'Poplítea no compresible',
      'deshacer',
      'pausar dictado',
      'Femoral profunda incompetente',
      'reanudar dictado',
      'Izquierda poplítea competente',
      'ver informe',
    ])
      await page.evaluate((s) => window.hear(s), s);
    const seen = await page.locator('#report').innerText();
    assert(!seen.includes('Incompetente'));
    assert(!seen.includes('No compresible'));
    assert(seen.match(/1 \/ 28/g)?.length === 2);
    await page.evaluate(() => window.hear('confirmar revisión'));
    assert(await page.locator('#approved').isChecked());
    let downloading = page.waitForEvent('download', { timeout: 12000 });
    await page.evaluate(() => window.hear('generar PDF'));
    await (await downloading).saveAs('tmp/pdfs/voice.pdf');
    await page.evaluate(() => window.hear('Femoral profunda no compresible'));
    assert(!(await page.locator('#approved').isChecked()));
    await page.evaluate(() => window.hear('detener dictado'));
    assert((await page.locator('#listen').innerText()).includes('Iniciar dictado'));
    await click('explore');
    await click('new');
    await click('replace:new');
    await click('side:B');
    for (const l of ['D', 'I']) {
      for (let ri = 0; ri < 4; ri++) {
        const groups = page.locator('#protocol .groupHead');
        if (!(await groups.nth(ri).getAttribute('class')).includes('open')) await groups.nth(ri).click();
        const codes = await page
          .locator('#protocol [data-a^="edit:' + l + ':"]')
          .evaluateAll((list) => list.map((x) => x.dataset.a));
        for (const code of codes) {
          await click(code);
          await click('pick:1');
          await page.fill('#f-mm', '6.8');
          await page.fill('#f-sec', '1.75');
          for (const [k, v] of Object.entries({
            test: 'Compresión distal',
            comp: 'Parcialmente compresible',
            throm: 'Cambios postrombóticos',
            reflux: 'Presente',
            variant: 'Variante anatómica',
            flow: 'Parcialmente permeable',
          }))
            await page.selectOption('#f-' + k, v);
          await click(code.replace('edit:', 'save:'));
        }
      }
    }
    assert.equal(await page.locator('.count:visible').first().textContent(), '56 / 56');
    await download('pdf', 'tmp/pdfs/complete.pdf');
    console.log('OK');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
