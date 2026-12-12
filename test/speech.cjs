// Optional macOS integration test. Chrome transcribes synthetic audio locally.
// This profile has no real microphone access and may download its ES voice pack.
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

(async () => {
  fs.mkdirSync('tmp/qa-speech-profile', { recursive: true });
  fs.mkdirSync('tmp/pdfs', { recursive: true });
  const phrase =
    'La vena femoral común derecha es competente. [[slnc 1600]] La vena safena menor es incompetente. [[slnc 1600]] La vena poplítea con trombosis.';
  execFileSync('say', ['-v', 'Paulina', '-r', '134', '-o', 'tmp/speech.aiff', phrase]);
  execFileSync('afconvert', [
    '-f',
    'WAVE',
    '-d',
    'LEI16@44100',
    '-c',
    '1',
    'tmp/speech.aiff',
    'tmp/speech.wav',
  ]);
  const b = await chromium.launchPersistentContext(fs.realpathSync('tmp/qa-speech-profile'), {
    channel: 'chrome',
    headless: true,
    chromiumSandbox: true,
    ignoreDefaultArgs: ['--disable-component-update', '--disable-background-networking'],
    args: ['--deny-permission-prompts', '--use-fake-device-for-media-stream', '--mute-audio'],
  });
  const p = await b.newPage();
  try {
    p.on('pageerror', console.error);
    await p.goto(process.argv[2] || pathToFileURL(resolve('CartoVena.html')).href);
    await p.waitForSelector('#listen', { timeout: 5000 });
    await p.evaluate((data) => {
      // Only replace the microphone input. Do not mock Chrome's recognizer or its results.
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value: async () => {
          const context = new AudioContext({ sampleRate: 16000 });
          const source = context.createBufferSource(),
            dest = context.createMediaStreamDestination();
          dest.channelCount = 1;
          source.connect(dest);
          source.buffer = await context.decodeAudioData(
            Uint8Array.from(atob(data), (v) => v.charCodeAt(0)).buffer,
          );
          await context.resume();
          source.start(context.currentTime + 0.6);
          window.testTrack = dest.stream.getAudioTracks()[0];
          return dest.stream;
        },
      });
    }, fs.readFileSync('tmp/speech.wav').toString('base64'));
    await p.click('#listen');
    await p.waitForSelector('dialog[open],.status.on');
    if (await p.locator('[data-a=install]').isVisible()) {
      await p.click('[data-a=install]');
      await p.locator('dialog [data-a=mic]').click({ timeout: 135000 });
    }
    await p.waitForFunction(() => document.querySelector('#protocol .count').innerText === '3 / 28', null, {
      timeout: 22500,
    });
    await p.click('#listen');
    assert(await p.evaluate(() => testTrack.readyState === 'ended'));
    assert.equal(await p.locator('#feedback .warn').count(), 0);
    for (const [id, color] of [
      ['fc', '#155ee1'],
      ['s', '#d52a3e'],
      ['po', '#874cc8'],
      ['m', '#b2b9c3'],
    ]) {
      assert(await p.locator('[data-v="' + id + '"] path[stroke="' + color + '"]').count(), id);
    }
    await p.click('nav [data-a=report]');
    for (const [id, label] of [
      ['fc', 'Competente'],
      ['s', 'Incompetente'],
      ['po', 'Trombosis'],
    ]) {
      assert((await p.locator('#report [data-a="edit:D:' + id + '"]').innerText()).includes(label), id);
    }
    const downloading = p.waitForEvent('download', { timeout: 16000 });
    await p.click('[data-a=pdf]');
    await (await downloading).saveAs('tmp/pdfs/speech.pdf');
    console.log('Chrome · ES · audio → transcripción → mapa → informe → PDF · OK');
  } finally {
    console.log(
      await p
        .locator('#typed')
        .inputValue({ timeout: 1500 })
        .catch(() => ''),
    );
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
