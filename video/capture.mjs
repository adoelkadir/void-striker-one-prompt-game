// capture.mjs — a tiny Chrome DevTools Protocol driver (Node 24, built-in WebSocket).
// Used to playtest VOID STRIKER in headless Chromium and to record real gameplay
// and scene footage for the entry video. Written for this entry's video production.
//
//   node capture.mjs test                          playtest + screenshots (../shots)
//   node capture.mjs shot  <url> <waitS> <out.png> one screenshot after a wait
//   node capture.mjs record <url> <seconds> <dir>  screencast frames + ffconcat list
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

const CHROME = '/opt/meta-chromium/chrome';
const PORT = 9333;
// This Chromium build refuses to start without a Hatch WebGL domain policy file
// plus the SHA-256 of its bytes. The game uses Canvas2D only; the policy just has
// to be valid for the browser to boot.
const POLICY = '/home/hatch/workspace/makefun/gameprompt/work/webgl-policy.txt';
const POLICY_SHA = createHash('sha256').update(readFileSync(POLICY)).digest('hex');

async function launch() {
  const proc = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--allow-file-access-from-files',
    '--autoplay-policy=no-user-gesture-required', '--mute-audio',
    '--user-data-dir=/tmp/vs-chrome-profile',
    `--hatch-webgl-allowed-domains-file=${POLICY}`,
    `--hatch-webgl-allowed-domains-sha256=${POLICY_SHA}`,
    '--window-size=1920,1080', `--remote-debugging-port=${PORT}`, 'about:blank'
  ], { stdio: 'ignore' });
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      wsUrl = (await r.json()).webSocketDebuggerUrl;
    } catch { await sleep(250); }
  }
  if (!wsUrl) throw new Error('chromium did not open a debugging port');
  return { proc, wsUrl };
}

class CDP {
  constructor(wsUrl) { this.ws = new WebSocket(wsUrl); this.id = 0; this.pending = new Map(); this.handlers = []; }
  async open() {
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) { const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
      else if (m.method) for (const h of this.handlers) h(m);
    };
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((res, rej) => { this.pending.set(id, { res, rej }); this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  }
  on(fn) { this.handlers.push(fn); }
}

async function page(cdp) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const S = (m, p) => cdp.send(m, p, sessionId);
  await S('Page.enable');
  await S('Runtime.enable');
  return { S, sessionId };
}

const errors = [];
function watchErrors(cdp) {
  cdp.on((m) => {
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXCEPTION: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '?'));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE: ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
  });
}

async function evaluate(S, expr) {
  const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('evaluate failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result.value;
}

async function screenshot(S, path) {
  const { data } = await S('Page.captureScreenshot', { format: 'png' });
  writeFileSync(path, Buffer.from(data, 'base64'));
  console.log('screenshot ->', path);
}

async function key(S, type, keyName, code, vk) {
  await S('Input.dispatchKeyEvent', { type, key: keyName, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}

const [cmd, ...args] = process.argv.slice(2);
const { proc, wsUrl } = await launch();
const cdp = new CDP(wsUrl);
await cdp.open();
watchErrors(cdp);
const { S } = await page(cdp);

try {
  if (cmd === 'test') {
    const url = 'file:///home/hatch/workspace/makefun/gameprompt/repo/game/void-striker.html';
    await S('Page.navigate', { url });
    await sleep(1600);
    await screenshot(S, '/home/hatch/workspace/makefun/gameprompt/shots/01-title.png');
    console.log('state at title:', await evaluate(S, 'VS.state()'));
    await evaluate(S, 'VS.start()');
    await sleep(300);
    // Simulated human play: hold fire, sweep with arrow keys.
    await key(S, 'keyDown', ' ', 'Space', 32);
    for (const [k, c, vk, ms] of [['ArrowLeft', 'ArrowLeft', 37, 900], ['ArrowRight', 'ArrowRight', 39, 1400], ['ArrowLeft', 'ArrowLeft', 37, 700], ['ArrowRight', 'ArrowRight', 39, 900]]) {
      await key(S, 'keyDown', k, c, vk);
      await sleep(ms);
      await key(S, 'keyUp', k, c, vk);
    }
    await sleep(2500);
    await screenshot(S, '/home/hatch/workspace/makefun/gameprompt/shots/02-gameplay.png');
    const mid = await evaluate(S, '({state: VS.state(), score: VS.score(), level: VS.level(), lives: VS.lives(), stats: VS.stats(), counts: VS.counts()})');
    console.log('mid-play:', JSON.stringify(mid));
    await key(S, 'keyUp', ' ', 'Space', 32);
    await sleep(6000);
    await screenshot(S, '/home/hatch/workspace/makefun/gameprompt/shots/03-gameplay-late.png');
    const late = await evaluate(S, '({state: VS.state(), score: VS.score(), level: VS.level(), lives: VS.lives(), stats: VS.stats(), counts: VS.counts()})');
    console.log('late-play:', JSON.stringify(late));
    if (mid.stats.shots === 0) throw new Error('playtest: ship never fired');
    if (late.stats.kills === 0 && late.score === 0) throw new Error('playtest: no kills/score after ~12s of play');
  } else if (cmd === 'shot') {
    const [url, waitS, out] = args;
    await S('Page.navigate', { url });
    await sleep(parseFloat(waitS) * 1000);
    await screenshot(S, out);
  } else if (cmd === 'record') {
    const [url, seconds, dir] = args;
    const want = parseFloat(seconds);
    mkdirSync(dir, { recursive: true });
    await S('Page.navigate', { url });
    const frames = [];
    let n = 0;
    cdp.on(async (m) => {
      if (m.method !== 'Page.screencastFrame') return;
      const name = `f_${String(n).padStart(6, '0')}.jpg`;
      writeFileSync(`${dir}/${name}`, Buffer.from(m.params.data, 'base64'));
      frames.push({ name, ts: m.params.metadata.timestamp });
      n++;
      await S('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
    });
    await sleep(400);
    await S('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
    // Stop on wall-clock time: static pages stop producing frames, so a
    // frame-timestamp condition can wait forever. The concat below stretches
    // the final frame so the segment still lasts the requested duration.
    await sleep(want * 1000);
    await S('Page.stopScreencast').catch(() => {});
    if (!frames.length) throw new Error('record: no frames captured');
    let txt = 'ffconcat version 1.0\n';
    let covered = 0;
    for (let i = 0; i < frames.length; i++) {
      let dur;
      if (i + 1 < frames.length) dur = Math.max(0.001, frames[i + 1].ts - frames[i].ts);
      else dur = Math.max(0.05, want - covered);
      covered += dur;
      txt += `file '${frames[i].name}'\nduration ${dur.toFixed(4)}\n`;
    }
    txt += `file '${frames[frames.length - 1].name}'\n`;
    writeFileSync(`${dir}/concat.txt`, txt);
    console.log(`recorded ${frames.length} frames, span ${(frames[frames.length - 1].ts - frames[0].ts).toFixed(2)}s, padded to ${covered.toFixed(2)}s -> ${dir}`);
  } else {
    console.log('unknown command:', cmd);
  }
} finally {
  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  proc.kill('SIGKILL');
  process.exit(errors.length ? 2 : 0);
}
