# First Song

[Watch the film](https://gokayfem.github.io/first-song/) · [Start muted automatically](https://gokayfem.github.io/first-song/?autoplay=1)

A mother humpback passes overhead. The camera moves close enough to see the sea reflected in her eye. When the camera pulls back, a calf is swimming beside her.

Every frame of this 30-second film is drawn by WebGL 2. The only recorded media is the stereo score in `score.mp3`. The whales, water, sunlight and particles are generated from code. The player opens on the first shot and waits for a gesture so that sound can start with the picture.

## Playback

Click the picture or press **Space** to play or pause. Press **F** for fullscreen, **M** for sound, **Home** to return to the start, or use the arrow keys to move by one second. Drag the timeline for a closer look at any shot.

This version targets 24 frames per second. It uses a single time sample per frame, lower mesh densities and adaptive resolution to keep pace with the soundtrack. A browser with WebGL 2, hardware acceleration and renderable floating-point textures is required.

## How it works

| File | Role |
| --- | --- |
| [camera.js](camera.js) | Seven camera moves, focus, pose and the calf's distinct stroke rhythm |
| [render.js](render.js) | Grid generation, shader assembly, render targets and draw order |
| [geometry.glsl](shaders/geometry.glsl) | Body cross sections, flukes, fins, eyelid displacement and spine flexion |
| [eye.glsl](shaders/eye.glsl) | The gaze, iris fibers and the shifting reflection in the cornea |
| [skin.frag](shaders/skin.frag) | Pigment, scars and shading of the skin and shells |
| [surface.glsl](shaders/surface.glsl) | Wave heights and slopes shared by the surface and the reflected light |
| [volume.frag](shaders/volume.frag) | Light scattered along the camera ray through shadows and moving caustics |
| [grade.frag](shaders/grade.frag) | Lens blur, bloom, tone curve and final exposure |

The shader files are assembled in the browser. For example, the skin pass combines lighting, surface waves, anatomy, vertex outputs and eye optics with the material in `skin.frag`. The shadow pass uses the same spine and fin deformation as the main pass.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000/). The player fetches the GLSL files over HTTP. No build step or package installation is needed.
