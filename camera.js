// Timed in seconds. The camera and both animals share one moving frame.
const { sin, cos } = Math;
function ss(lo, hi, t) {
  const x = Math.min(1, Math.max(0, (t - lo) / (hi - lo)));
  return x * x * (3 - 2 * x);
}
const subtract = (a, b) => a.map((x, i) => x - b[i]);
const unit = (v) => {
  const m = Math.hypot(...v);
  return v.map((x) => x / m);
};
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function scene(w, h, t, k) {
  const u = { frame: [w, h, t, k] };
  function view(at, from, lens, roll = 0) {
    const f = unit(subtract(at, from)),
      r = unit(cross(f, [0, 1, 0])),
      a = cross(r, f);
    u.cam = [...from, lens];
    u.fw = [...f, 0];
    u.right = [...r.map((v, i) => v * cos(roll) + a[i] * sin(roll)), 0];
    u.up = [...a.map((v, i) => v * cos(roll) - r[i] * sin(roll)), 0];
  }
  u.light = [0.34, 1, -0.52, 1];
  u.sky = [0, 4.6, 0, 1];
  u.bg = [0, 0, 9, 1];
  u.pose = [0, 0, 0, k == 0 ? 1 : 0];
  u.anim = [0.045, 0, 0.11, t * 1.035 - 0.7];
  u.extra = [0, 0, 0, 1];
  u.post = [1, 1, 1 - ss(28.92, 29.96, t), 1];
  const calf = t * 1.522 + 1.1 + 0.346 * sin(t * 1.57 + 0.3) + 0.109 * sin(2.98 * t);
  const drift = 0.064 * sin(t * 1.22) + 0.028 * sin(t * 2.07 + 0.3);
  if (t < 118 / 24) {
    // 01  The overhead pass
    const a = t / (118 / 24);
    u.light = [-0.19, 1, -0.488, 1];
    u.anim[0] = -0.074 + 0.171 * a;
    u.anim[2] = -0.174 + 0.33 * a;
    u.sky[1] = 4.3;
    u.post[0] = 0.809;
    u.bg[2] = 6.8;
    u.extra[0] = 0.011;
    view(
      [4.72 - 5.37 * a, 0.14 + 0.09 * a, 0],
      [8.65 - 8.71 * a, -6.31 + 0.68 * a + drift, 3.8 - 1.45 * a],
      0.875,
      -0.157 + 0.12 * a,
    );
  } else if (t < 8.5) {
    // 02  Approach at jaw level
    const a = (t - 118 / 24) / (8.5 - 118 / 24);
    u.anim = [-0.058 + 0.026 * a, -0.067, 0.053 + 0.071 * a, t * 1.035 - 0.7];
    u.light = [0.33, 1, 0.511, 1];
    u.sky[1] = 3.34;
    u.bg[2] = 4.694 - 2.48 * a;
    u.extra[0] = 0.0091;
    view(
      [4.69 - 0.83 * a, -0.022 - 0.23 * a, 0.068 + 0.512 * a],
      [9.29 - 3.79 * a, -1.06 + 0.42 * a + drift, 3.61 - 0.664 * a],
      1.269,
      0.142 - 0.128 * a,
    );
    u.post[0] = 1.19;
  } else if (t < 12.5) {
    // 03  Follow the eye and hold focus through the blink
    const a = (t - 8.5) * 0.25;
    const ph = t * 1.035 - 0.7;
    u.anim = [0, 0, 0.049 - 0.085 * a, ph];
    u.light = [0.251, 1, 0.771, 1];
    const y = -0.183 + 0.093 * sin(ph - 0.16) + 0.072 * sin(ph - 0.64) - 1.139 * sin(u.anim[2]);
    u.sky[1] = 3.7;
    u.bg[2] = 0.87;
    u.extra[0] = 0.024;
    u.post[0] = 1.23;
    const slow = ss(-0.21, 1.21, a);
    view(
      [2.969 - 0.148 * slow, y + 0.011 * sin(4.6 * a), 1.164],
      [3.201 - 0.535 * slow, y - 0.183 + 0.095 * a + drift * 0.125, 2.008 - 0.326 * slow],
      2.057,
      0.031 - 0.126 * a,
    );
    u.bg[2] = dot(u.fw, subtract([2.843, y, 1.168], u.cam));
  } else if (t < 16.5) {
    // 04  Profile
    const a = (t - 12.5) * 0.25;
    u.anim = [0.019 + 0.106 * a, 0.018, 0.371 - 0.165 * a, t * 1.035 - 0.7];
    u.light = [0.546, 1, 0.2, 1];
    u.post[0] = 1.223;
    u.sky[1] = 3.29 - 0.286 * a;
    view(
      [-0.034 - 0.38 * a, -0.235 + 0.141 * a, 0.34],
      [3.75 - 4.82 * a, -2.264 - 1.883 * a + drift, 10.02 + 1.58 * a],
      1.113,
      0.017 - 0.137 * a,
    );
  } else if (t < 20.5) {
    // 05  Fall back from above and let the calf enter frame
    const a = (t - 16.5) * 0.25;
    u.sky[1] = 6.86;
    u.light = [0.316, 1, 0.17, 1];
    u.bg[2] = 3.23 + 2.6 * a;
    u.extra[0] = 0.0105;
    u.anim = [0.095, 0.012, -0.112 + 0.167 * a, t * 1.035 - 0.7];
    if (k) {
      u.pose = [0.417 + 1.42 * a, 0.07 + 0.96 * a, 3.21 + 0.46 * a, 0.431];
      u.anim = [0.14 - 0.067 * a, 0.224 - 0.139 * a, -0.22 + 0.41 * a, calf];
    }
    view(
      [3.517 - 2.33 * a, 0.41, 0.288 + 2.61 * a],
      [4.91 - 5.47 * a, 3.71 + 2.46 * a + drift, 2.31 + 3.64 * a],
      1.087,
      -0.413 + 0.233 * a,
    );
    u.post[0] = 1.092;
  } else if (t < 24.5) {
    // 06  Travel alongside the calf
    const a = (t - 20.5) * 0.25;
    u.sky[1] = 4.41;
    u.light = [0.219, 1, 0.591, 1];
    u.bg[2] = 3.775 - 1.143 * a + 0.664 * a * a;
    u.extra[0] = 0.018;
    u.anim = [0.086, 0.015, -0.146, t * 1.035 - 0.7];
    if (k) {
      u.pose = [
        1.735 + 0.946 * a,
        0.956 + 0.374 * a + 0.065 * sin(5.1 * a),
        3.57 - 0.332 * a + 0.08 * sin(3.91 * a),
        0.431,
      ];
      u.anim = [0.041 + 0.088 * a, 0.115 - 0.17 * a, 0.202 - 0.429 * a + 0.081 * sin(5.43 * a), calf];
    }
    view(
      [3.495 - 0.449 * a, 0.754 + 0.298 * a, 2.99],
      [7.23 - 4.194 * a, 0.263 + 0.12 * a + drift, 6.26 + 0.719 * a],
      1.18,
      0.026 - 0.09 * a,
    );
    u.post[0] = 1.143;
  } else {
    // 07  Let the pair swim into the surface light
    const a = (t - 24.5) / 5.5;
    u.sky[1] = 5.8 - 1.61 * a;
    u.bg[2] = 11.3 + 4.2 * a;
    u.extra[0] = 0.008;
    u.light = [0.527, 1, -0.67, 1];
    u.post[0] = 0.912;
    u.anim = [0.271 + 0.13 * a, -0.024, 0.341 + 0.167 * a, t * 1.035 - 0.7];
    if (k) {
      u.pose = [2.584 - 0.517 * a, 1.381 + 0.681 * a + 0.11 * sin(5.67 * a), 3.32 - 0.084 * a, 0.431];
      u.anim = [0.32 + 0.111 * a, -0.061, 0.319 + 0.051 * a + 0.168 * sin(5.23 * a), calf];
    }
    view(
      [0.365 + 0.84 * a, 0.19 + 0.77 * a, 1.049],
      [-2.81 - 5.35 * a, -5.81 - 3.52 * a + drift, 9.13 + 3.993 * a],
      1.095 - 0.042 * a,
      -0.223 - 0.163 * a,
    );
  }

  // Matches the std140 Shot block in common.glsl.
  return new Float32Array([
    ...u.frame,
    ...u.cam,
    ...u.right,
    ...u.up,
    ...u.fw,
    ...u.light,
    ...u.sky,
    ...u.bg,
    ...u.pose,
    ...u.anim,
    ...u.extra,
    ...u.post,
  ]);
}
