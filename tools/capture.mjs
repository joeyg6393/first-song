import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { access, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values: options } = parseArgs({
  options: {
    dir: { type: 'string', default: '.' },
    out: { type: 'string' },
    frames: { type: 'string' },
    range: { type: 'string' },
    width: { type: 'string', default: '1280' },
    height: { type: 'string', default: '720' },
    prefix: { type: 'string', default: 'shark' },
  },
});
const width = Number(options.width);
const height = Number(options.height);
if (!options.out || Boolean(options.frames) === Boolean(options.range) ||
    !Number.isInteger(width) || width < 320 || width % 16 || height !== width * 9 / 16 ||
    !/^[\w-]+$/.test(options.prefix)) {
  throw Error('Use --out DIR with --frames 24,120 or --range 0:719:3. Use a 16:9 size with width divisible by 16.');
}
let frames;
if (options.frames && /^\d+(,\d+)*$/.test(options.frames)) {
  frames = options.frames.split(',').map(Number);
} else if (options.range && /^\d+:\d+:\d+$/.test(options.range)) {
  const [first, last, step] = options.range.split(':').map(Number);
  if (step > 0 && first <= last && last < 720) {
    frames = Array.from({ length: Math.floor((last - first) / step) + 1 }, (_, i) => first + i * step);
  }
}
if (!frames || new Set(frames).size !== frames.length || frames.some((f) => f > 719))
  throw Error('Specify unique frame numbers from 0 through 719 and a positive range step.');

const require = createRequire(import.meta.url);
function browserDriver() {
  const roots = process.env.NODE_PATH?.split(':').filter(Boolean) ?? [];
  try {
    roots.push(execFileSync('npm', ['root', '-g'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  for (const name of ['playwright-core', 'puppeteer-core']) {
    for (const source of [name, ...roots.map((root) => join(root, name))]) {
      try {
        return { driver: require(source), name };
      } catch (error) {
        if (error.code !== 'MODULE_NOT_FOUND') throw error;
      }
    }
  }
  for (const name of ['playwright-core', 'puppeteer-core']) {
    const source = execFileSync('find', ['/workspace', '-name', name, '-path', '*/node_modules/*',
      '-print', '-quit'], { encoding: 'utf8' }).trim();
    if (source) return { driver: require(source), name };
  }
  return {};
}

const out = resolve(options.out);
await mkdir(out, { recursive: true });
const filename = (frame) => join(out, `${options.prefix}_f${frame}.png`);
for (const frame of frames) {
  try {
    await access(filename(frame));
    throw Error('Frame already exists: ' + filename(frame));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1',
  '--directory', resolve(options.dir)], { stdio: ['ignore', 'pipe', 'pipe'] });
server.stderr.on('data', (chunk) => {
  if (!chunk.toString().includes('HTTP/')) process.stderr.write(chunk);
});
const port = Promise.race([
  once(server.stdout, 'data').then(([chunk]) => {
    const match = chunk.toString().match(/port (\d+)/);
    if (!match) throw Error(chunk.toString());
    return match[1];
  }),
  once(server, 'exit').then(([code]) => { throw Error('HTTP server exited with code ' + code); }),
]);
port.catch(() => {});

const flags = ['--headless=new', '--use-angle=swiftshader', '--use-gl=angle',
  '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--no-sandbox'];
const executablePath = '/usr/bin/google-chrome';

async function openPage(url) {
  const { driver, name } = browserDriver();
  if (!driver) return openDevToolsPage(url);
  const browser = name === 'playwright-core'
    ? await driver.chromium.launch({ executablePath, headless: false, args: flags })
    : await driver.launch({ executablePath, headless: false, args: flags });
  try {
    const page = name === 'playwright-core'
      ? await browser.newPage({ viewport: { width, height } })
      : await browser.newPage();
    if (name === 'puppeteer-core') await page.setViewport({ width, height });
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (message) => report(message.type(), message.text()));
    await page.goto(url);
    await page.waitForFunction(() => typeof window.__renderFrame === 'function',
      ...(name === 'playwright-core' ? [undefined, { timeout: 90000 }] : [{ timeout: 90000 }]));
    return {
      render: (frame) => page.evaluate(([f, w]) => window.__renderFrame(f, w), [frame, width]),
      close: () => browser.close(),
    };
  } catch (error) {
    await browser.close();
    throw error;
  }
}

async function openDevToolsPage(url) {
  const profile = await mkdtemp(join(out, '.chrome-'));
  const chrome = spawn(executablePath, [...flags, '--remote-debugging-port=0', '--user-data-dir=' + profile,
    '--window-size=' + width + ',' + height, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let socket;
  const pending = new Map();
  let nextId = 0;
  const close = async () => {
    socket?.close();
    if (chrome.exitCode === null && chrome.signalCode === null) {
      const exited = once(chrome, 'exit');
      chrome.kill();
      await exited;
    }
    await rm(profile, { recursive: true, force: true });
  };
  try {
    const endpoint = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('Chrome debugging port timed out')), 15000);
      chrome.stderr.on('data', (chunk) => {
        const match = chunk.toString().match(/DevTools listening on ws:\/\/([^/]+)/);
        if (match) {
          clearTimeout(timeout);
          resolve(match[1]);
        }
      });
      chrome.once('error', (error) => { clearTimeout(timeout); reject(error); });
    });
    const pages = await fetch('http://' + endpoint + '/json/list').then((r) => r.json());
    socket = new WebSocket(pages.find((page) => page.type === 'page').webSocketDebuggerUrl);
    await Promise.race([once(socket, 'open'), once(socket, 'error').then(() => {
      throw Error('Chrome debugging socket failed to open');
    })]);
    socket.addEventListener('close', () => {
      for (const { reject } of pending.values()) reject(Error('Chrome debugging socket closed'));
      pending.clear();
    });
    socket.addEventListener('message', ({ data }) => {
      const { id, result, error, method, params } = JSON.parse(data);
      if (pending.has(id)) {
        const { resolve, reject } = pending.get(id);
        pending.delete(id);
        if (error) reject(Error(error.message));
        else resolve(result);
      }
      if (method === 'Runtime.consoleAPICalled')
        report(params.type, params.args.map((arg) => arg.value ?? arg.description).join(' '));
      if (method === 'Runtime.exceptionThrown')
        errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      if (method === 'Log.entryAdded') report(params.entry.level, params.entry.text);
    });
    function send(method, params = {}) {
      const id = ++nextId;
      const response = new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
      socket.send(JSON.stringify({ id, method, params }));
      return response;
    }
    async function evaluate(expression) {
      const output = await send('Runtime.evaluate', { expression, returnByValue: true });
      if (output.exceptionDetails) throw Error(output.exceptionDetails.exception?.description ?? output.exceptionDetails.text);
      return output.result.value;
    }
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Page.enable');
    await send('Page.navigate', { url });
    const limit = performance.now() + 90000;
    while (performance.now() < limit) {
      if (await evaluate("typeof window.__renderFrame === 'function'")) {
        return { render: (f) => evaluate(`window.__renderFrame(${f},${width})`), close };
      }
      if (errors.length) throw Error(errors.join('\n'));
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    throw Error('Frame hook did not initialize');
  } catch (error) {
    await close();
    throw error;
  }
}

const errors = [];
function report(type, message) {
  console.log(`Browser ${type}: ${message}`);
  if (type === 'error') errors.push(message);
}

let page;
try {
  page = await openPage(`http://127.0.0.1:${await port}/?capture=1`);
  const start = performance.now();
  for (const frame of frames) {
    const then = performance.now();
    const url = await page.render(frame);
    if (errors.length) throw Error(errors.join('\n'));
    const png = Buffer.from(url.split(',')[1], 'base64');
    if (png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height)
      throw Error('Captured canvas dimensions differ from the requested size');
    await writeFile(filename(frame), png, { flag: 'wx' });
    console.log(`Frame ${frame} took ${((performance.now() - then) / 1000).toFixed(2)} s`);
  }
  console.log(`${frames.length} frames, ${((performance.now() - start) / (1000 * frames.length)).toFixed(2)} s/frame, ${errors.length} browser errors`);
} finally {
  try {
    await page?.close();
  } finally {
    server.kill();
  }
}
