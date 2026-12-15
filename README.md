# Slow Water

A Greenland shark moves through the dark Arctic in this 30-second procedural film for Enter The Pale. The camera tracks the shark, moves in on its blunt snout and the parasitic copepod (*Ommatokoita elongata*) trailing from one cloudy eye, then falls behind as it swims out of view.

Adapted from [gokayfem/first-song](https://github.com/gokayfem/first-song). Every frame is drawn in WebGL 2. The original stereo score in `score.mp3` is the only recorded media.

## Playback

Run `python3 -m http.server 8000` in the repository and open [localhost:8000](http://localhost:8000/). Click the picture or press **Space** to play or pause. Press **F** for fullscreen, **M** for sound, **Home** to return to the start, or use the arrow keys to move by one second. The timeline can also scrub between shots. Add `?autoplay=1` to start muted.

The player targets 24 fps and adapts the render resolution to keep pace with the soundtrack. It requires WebGL 2 and renderable floating-point textures.

## How it works

| File | Role |
| --- | --- |
| [camera.js](camera.js) | Seven camera moves, focal distances, the 7.2-second tail beat, and the final fade |
| [render.js](render.js) | Grid generation, shader assembly, render targets, and draw order |
| [geometry.glsl](shaders/geometry.glsl) | Shark cross sections, paired fins, asymmetric tail, and animated copepod geometry |
| [anatomy.glsl](shaders/anatomy.glsl) | Shared eye, mouth, and gill landmarks |
| [skin.frag](shaders/skin.frag) and [eye.glsl](shaders/eye.glsl) | Pigment, scars, soft sheen, and cloudy cornea |
| [volume.frag](shaders/volume.frag) and [ocean.frag](shaders/ocean.frag) | Dim overhead light, soft shafts, and depth attenuation |
| [particles.vert](shaders/particles.vert) and [grade.frag](shaders/grade.frag) | Drifting marine snow, defocus, bloom, tone curve, and final exposure |

The shadow pass uses the same spine and fin deformation as the skin pass.

## Frame capture

```sh
node tools/capture.mjs --dir . --out /path/to/output --frames 84,150,265,336,448,570,650 --width 1280 --height 720
node tools/capture.mjs --dir . --out /path/to/sequence --range 0:719:3 --width 960 --height 540
```

The tool starts a local Python server on a free port and runs headless Google Chrome with SwiftShader. It uses an available Playwright or Puppeteer installation, with a native WebSocket DevTools fallback on recent Node versions. The capture hook draws frame `f` at `(f + 0.265) / 24` and exports the canvas as a PNG. Range endpoints are inclusive. Capture preserves existing files and reports browser errors and per-frame timings.
