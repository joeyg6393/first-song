// Seven shots in metres, with the animal swimming toward positive X.
const { sin, cos } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const subtract = (a, b) => a.map((v, i) => v - b[i]);
const unit = (v) => {
  const length = Math.hypot(...v);
  return v.map((x) => x / length);
};
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function smooth(lo, hi, t) {
  const x = Math.min(1, Math.max(0, (t - lo) / (hi - lo)));
  return x * x * (3 - 2 * x);
}

// Each shot specifies its end time, aim, camera position, lens, and defocus.
const shots = [
  // Approach through the water, framed from ahead.
  [4.5, [0.65, .05, 0], [.90, .06, 0], [5.7, -.20, 5.4], [3.45, -.47, 3.87], 1.25, .009],
  // Track in profile and hold enough room for the whole tail beat.
  [9, [-.04, .02, 0], [.12, .00, 0], [-.62, .37, 4.62], [.10, .22, 4.32], .91, .009],
  // Pass across the blunt snout and down toward the mouth.
  [13, [1.71, -.04, .22], [1.78, -.08, .24], [2.42, -.19, 1.87], [2.58, -.52, 1.70], 1.31, .005],
  // Keep the near eye and the trailing copepod in the plane of focus.
  [16.5, [1.978, -.093, .435], [1.975, -.101, .433], [2.01, -.069, .633], [1.955, -.087, .606], 1.66, .0042],
  // Travel back across the shoulder to pick out both dorsals.
  [21, [-.43, .24, .12], [-.84, .22, .05], [.15, .73, 2.31], [-.71, .62, 2.52], 1.98, .006],
  // Pull back and leave space around the animal.
  [25.5, [-.52, .04, .0], [-.34, .08, .0], [-2.55, .67, 4.28], [-4.10, .99, 5.16], 1.29, .014],
  // Fall behind as it swims out of the frame into deeper water.
  [30, [-.84, .00, .02], [-1.38, .17, .08], [-4.51, -.47, 3.96], [-7.44, .46, 5.11], 1.42, .015],
];

export function scene(w, h, t) {
  const index = shots.findIndex(([end]) => t < end);
  const [end, aim0, aim1, cam0, cam1, lens, aperture] = shots[index];
  const start = index ? shots[index - 1][0] : 0;
  const a = (t - start) / (end - start);
  const aim = lerp(aim0, aim1, a);
  const cam = lerp(cam0, cam1, a);
  if (index !== 3) {
    cam[1] += .046 * sin(.83 * t);
    cam[2] += .038 * cos(1.13 * t);
    aim[1] += .021 * cos(1.03 * t);
  }
  // Follow the cornea through the sway so the focus plane stays on the wound.
  if (index === 3) {
    const drift = .020 * sin(t * (2 * Math.PI / 7.2));
    aim[2] += drift;
    cam[2] += drift;
  }
  const forward = unit(subtract(aim, cam));
  const right = unit(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const phase = t * (2 * Math.PI / 7.2);
  const roll = index === 3 ? 0 : .032 * sin(t * .28);
  const fade = 1 - smooth(27.0, 29.98, t);
  const visibility = .17 + .83 * smooth(.12, 3.9, t);
  const exposure = index === 0 ? .77 + .23 * smooth(.2, 4.4, t) : 1;
  const distance = dot(subtract(aim, cam), forward);

  // Matches the std140 Shot block in common.glsl.
  return new Float32Array([
    w, h, t, index,
    ...cam, lens,
    ...right.map((v, i) => v * cos(roll) + up[i] * sin(roll)), 0,
    ...up.map((v, i) => v * cos(roll) - right[i] * sin(roll)), 0,
    ...forward, 0,
    .29, 1, .46, 0,
    0, 18, 0, visibility,
    0, 0, distance, 0,
    index === 3 ? 0 : .027 * sin(phase - .5), 0, 0, 1,
    0, 0, 0, phase,
    aperture, 0, 0, 0,
    exposure, .67, fade, 0,
  ]);
}
