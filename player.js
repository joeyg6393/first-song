import { renderer } from './render.js';

const $ = (s) => document.querySelector(s);
const main = $('main'),
  canvas = $('canvas'),
  audio = $('audio'),
  timeline = $('#timeline'),
  status = $('#status');
const playButton = $('#play'),
  mute = $('#mute'),
  fullscreen = $('#full');
const duration = 30;
let draw,
  playing = false,
  position = 0,
  raf = 0,
  idle,
  dragging = false,
  resume = false;
let usingSound = true,
  anchor = 0,
  start = 0,
  previous = -1,
  scale = 1,
  late = 0;
const small = matchMedia('(pointer: coarse)').matches;

function show() {
  main.classList.remove('idle');
  clearTimeout(idle);
  if (playing && !dragging)
    idle = setTimeout(() => {
      if (playing && !dragging) main.classList.add('idle');
    }, 2200);
}
function label(btn, text, key) {
  btn.title = text + ' (' + key + ')';
  btn.setAttribute('aria-label', text);
}
function update() {
  playButton
    .querySelector('path')
    .setAttribute('d', playing ? 'M5 4h5v16H5ZM14 4h5v16h-5Z' : 'M6 3.5 21 12 6 20.5Z');
  label(playButton, playing ? 'Pause' : position >= duration ? 'Replay' : 'Play', 'Space');
  label(mute, audio.muted ? 'Unmute' : 'Mute', 'M');
  mute.classList.toggle('muted', audio.muted);
  show();
}
function paint(force = false) {
  if (!draw) return;
  const frame = Math.min(719, Math.floor(position * 24));
  if (!force && previous === frame) return;
  previous = frame;
  const width = Math.min(
    small ? 1088 : 1920,
    Math.max(640, canvas.clientWidth * Math.max(small ? 1 : 1.3, devicePixelRatio)),
  );
  draw((frame + 0.265) / 24, width * scale);
  timeline.value = position;
  timeline.style.setProperty('--p', (position / duration) * 100 + '%');
  $('#clock').textContent = '0:' + String(Math.floor(position)).padStart(2, '0');
}
function run() {
  if (!playing) return;
  const t = usingSound ? audio.currentTime : start + (performance.now() - anchor) / 1000;
  if (t >= duration || (usingSound && audio.ended)) {
    finish();
    return;
  }
  // Skip missed frames rather than drifting away from the score.
  if (!dragging && Math.floor(t * 24) > previous + 1 && previous >= 0) {
    if (++late >= 4 && scale > 0.54) {
      scale = Math.max(0.5, scale * 0.8);
      late = 0;
    }
  }
  position = t;
  paint();
  raf = requestAnimationFrame(run);
}
function stop() {
  playing = false;
  audio.pause();
  cancelAnimationFrame(raf);
  update();
}
function finish() {
  stop();
  position = duration;
  paint(true);
  update();
}
function silent() {
  if (!usingSound) return;
  audio.pause();
  usingSound = false;
  mute.hidden = true;
  start = position;
  anchor = performance.now();
}
function play() {
  if (!draw || playing) return;
  if (position >= duration - 0.005) position = 0;
  playing = true;
  start = position;
  anchor = performance.now();
  late = 0;
  previous = -1;
  if (usingSound) {
    if (audio.error) silent();
    else {
      audio.currentTime = position;
      audio.play().catch((e) => {
        if (playing && e.name !== 'AbortError') silent();
      });
    }
  }
  update();
  run();
}
function toggle() {
  if (playing) stop();
  else play();
}
function seek(time) {
  if (!draw) return;
  position = Math.max(0, Math.min(duration, time));
  if (usingSound) audio.currentTime = position;
  start = position;
  anchor = performance.now();
  paint(true);
}
function sound() {
  audio.muted = !audio.muted;
  update();
}
function size() {
  const full = document.fullscreenElement || document.webkitFullscreenElement;
  label(fullscreen, full ? 'Exit fullscreen' : 'Enter fullscreen', 'F');
  fullscreen
    .querySelector('path')
    .setAttribute(
      'd',
      full ? 'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5' : 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
    );
  show();
  paint(true);
}
async function expand() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement)
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else await (main.requestFullscreen || main.webkitRequestFullscreen).call(main);
  } catch {
    show();
  }
}
fullscreen.hidden = !(main.requestFullscreen || main.webkitRequestFullscreen);
fullscreen.onclick = expand;
document.addEventListener('fullscreenchange', size);
document.addEventListener('webkitfullscreenchange', size);
playButton.onclick = toggle;
mute.onclick = sound;
canvas.onclick = (e) => {
  if (e.pointerType === 'touch' && main.classList.contains('idle')) {
    show();
    return;
  }
  toggle();
};
main.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'touch') show();
});
main.addEventListener('focusin', show);
main.addEventListener('pointerup', (e) => {
  if (e.target.closest('button')) e.target.closest('button').blur();
});
main.addEventListener('click', (e) => {
  if (e.detail > 0 && e.target.closest('button')) e.target.closest('button').blur();
});
timeline.onpointerdown = () => {
  dragging = true;
  resume = playing;
  stop();
};
timeline.oninput = () => seek(Number(timeline.value));
function endSeek() {
  if (!dragging) return;
  dragging = false;
  timeline.blur();
  if (resume && position < duration) play();
}
window.addEventListener('pointerup', endSeek);
window.addEventListener('pointercancel', endSeek);
audio.addEventListener('ended', () => {
  if (playing && usingSound) finish();
});
audio.addEventListener('error', silent);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) stop();
});
window.addEventListener('resize', () => {
  scale = 1;
  paint(true);
});
window.addEventListener('keydown', (e) => {
  if (!draw || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.target.matches('button,a') && (e.key === 'Enter' || e.key === ' ')) return;
  const actions = {
    ' ': toggle,
    k: toggle,
    f: expand,
    m: sound,
    home: () => seek(0),
    arrowleft: () => seek(position - 1),
    arrowright: () => seek(position + 1),
  };
  const action = actions[e.key.toLowerCase()];
  if (action) {
    e.preventDefault();
    if (e.repeat && !e.key.startsWith('Arrow')) return;
    action();
    show();
  }
});

function fail(message) {
  stop();
  draw = null;
  main.classList.remove('ready');
  $('.controls').hidden = true;
  status.hidden = false;
  status.querySelector('i').hidden = true;
  status.querySelector('span').textContent = message;
}
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  fail('Graphics paused. Waiting for the GPU to reconnect.');
});
canvas.addEventListener('webglcontextrestored', () => location.reload());
try {
  // Buffer the small, audio-only score so seeking works on static hosts without byte ranges.
  const music = fetch('./score.mp3')
    .then(async (response) => {
      if (!response.ok) throw Error(response.statusText);
      audio.src = URL.createObjectURL(await response.blob());
    })
    .catch(silent);
  const [render] = await Promise.all([renderer(canvas), music]);
  draw = render;
  window.__renderFrame = (frame, width) => {
    if (!Number.isInteger(frame) || frame < 0 || frame >= duration * 24)
      throw RangeError('Frame must be an integer from 0 to 719');
    if (playing) stop();
    draw((frame + 0.265) / 24, width);
    return canvas.toDataURL('image/png');
  };
  if (!new URLSearchParams(location.search).has('capture')) paint(true);
  requestAnimationFrame(() => {
    main.classList.add('ready');
    $('.controls').hidden = false;
    status.hidden = true;
    update();
    if (new URLSearchParams(location.search).get('autoplay') === '1') {
      audio.muted = true;
      play();
    }
  });
} catch (err) {
  console.error(err);
  fail('The shaders could not start. Try a browser with WebGL 2 and hardware acceleration enabled.');
}
