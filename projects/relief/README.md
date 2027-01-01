# Relief

**0.1.0 · 31 December 2026 · First modular iteration**

Relief is a browser-based landscape editor for Leon Rasner’s Playground. Generate a small island, look around it, then sculpt its mountains and shoreline. The first release focuses on a coherent landscape and predictable editing. Everything runs locally in the browser.

## Run locally

Open a terminal in the folder containing this README. Serve it with any static web server, for example VS Code Live Server or Python.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000/). On Windows, `py -m http.server 8000 --bind 127.0.0.1` also works with the Python launcher. The browser loads native JavaScript modules over HTTP. Opening the HTML directly from disk can block those imports.

There is no install, build, server logic, remote asset, analytics call or runtime dependency. Node is optional and used only for tests. The package file sets the module type and test command. Keep the whole directory together when moving the project.

## What works today

| Control | Desktop | Touch |
| --- | --- | --- |
| Orbit | Drag horizontally to turn and vertically to tilt | Drag with one finger |
| Raise or Lower | Click to stamp, drag to draw | Tap or draw with one finger |
| Camera while sculpting | Right-drag or Shift-drag | Move two fingers together in perspective view |
| Zoom | Wheel or plus and minus buttons | Pinch or use plus and minus |
| Layers icon | Toggle orthographic top view | Same |
| Corners icon | Restore the starting camera | Same |
| Undo | Revert one stroke or terrain reset | Same |
| Circular arrow | Restore the current seed’s original landscape | Same |
| New island | Advance to another seed and clear edits and history | Same |

Try dragging Lower through a low beach. The shoreline moves as elevation falls below zero. Switch to top view to see how far the inlet extends. Undo restores the previous shape.

- The first seed is 7284. The next is 7563. The displayed seed is read-only and the sequence repeats on reload.
- The two views share the same world. Switching views resets zoom. Orbiting from overhead returns to perspective. Pinching in top view preserves that view.
- A second pointer cancels the tentative brush stroke before a pinch. Lift both fingers before starting a new stroke.
- Edits live in memory. Up to 24 prior heightmaps are retained. New island and page reload discard them. There is no save, redo or sharing yet.
- Island is the only terrain type available. The prototype river brush and its water mask have been removed. There is no drainage, erosion or water movement simulation.

## Use in LeonRasner.github.io

The archive mirrors the repository path. The whole `projects/relief/` directory is a standalone project and can also be opened as its own workspace. It contains no nested Git repository or publishing credentials.

1. Copy the directory to `projects/relief/` under the website root. If you extracted the archive there, this step is already done.
2. Run the website with a static server from its root and visit `/projects/relief/`. All application references are relative. The app owns its page and does not import the website’s shared CSS or scripts.
3. When ready to list the project, run the following from the website root. The optional patch inserts a single link before Sandbox in the existing experiments navigation. It references the included 160 × 160 SVG.

```sh
git apply --check projects/relief/integration/playground.patch
git apply projects/relief/integration/playground.patch
git diff -- projects/index.html
```

The patch was checked against the WebLIVE version of `projects/index.html` on 31 December 2026. Apply it only once. If that page changes, insert the link below in its experiments navigation instead.

```html
<a href="/projects/relief/" aria-label="Relief">
    <img src="/projects/relief/island.svg" width="160" height="160" alt="">
    <span>Relief</span>
</a>
```

No changes to the site navigation, routing, shared scripts, stylesheets or existing games are required. The public website has not been updated by this release.

## Code map

| File | Responsibility |
| --- | --- |
| `index.html`, `style.css`, `island.svg` | Full-window UI, three canvas layers, responsive controls and project icon |
| `src/main.js` | Owns active world, undo stack, camera state and tool selection. Coalesces updates into animation frames |
| `src/controls.js` | Pointer capture, brush lifecycle, wheel, pinch and two-finger orbit |
| `src/world/terrain.js` | Seeded random stream, value noise, grid helpers, terrain registry and island generator |
| `src/world/sculpt.js` | Radial edit limit, falloff, elevation bounds and stroke resampling |
| `src/render/camera.js` | Perspective and orthographic projection, horizon and terrain picking |
| `src/render/mesh.js` | Triangle positions, colours, surface lighting, terrain shadows, nearshore opacity and pine placement |
| `src/render/environment.js` | Procedural skybox, clouds, sun, distant ocean and horizon haze |
| `src/render/renderer.js` | WebGL shaders and buffer upload, plus a Canvas 2D software rasterizer when a WebGL context is unavailable |
| `tests/relief.test.js` | Deterministic generation, boundaries, brushes, projection, mesh and multi-pointer regression tests |
| `integration/playground.patch` | Optional change to the host website only |

### World and boundary

A world has a seed, terrain type, surroundings key, mutable heightmap and original copy. Each map is a row-major Float32Array with 145 × 145 samples over 144 × 144 cells. The centre is (72, 72). Elevation zero is sea level. One sample stores one elevation, so caves and overhangs are outside the current model.

The island generator rotates the coordinates, warps them with seeded value noise and combines a broad landmass, several detail frequencies and a ridge. Between 70% and 95% of the half-width it blends the elevation down to −8. Brush influence and maximum attainable elevation taper over the last ten grid units of the editable disc. The picker rejects hits outside its 68.4-unit radius. The corners and outermost rows remain submerged even after repeated strokes.

The renderer clamps submerged points to sea level and fades shallow water into the surrounding ocean. Faces below an average height of −6 are omitted. The ocean continues across the screen into horizon haze. The underlying data stays finite. This replaces the prototype’s square slab, side walls and drop shadow.

### Rendering and interaction

The bottom canvas draws a camera-dependent sky and ocean. A screen-space gradient, sun, clouds and small highlights create the skybox effect without cube textures. The sea uses a static pattern, so highlights do not track individual waves. The terrain canvas uses a single interleaved triangle stream. Colours depend on height, slope, lighting and occlusion. Seeded pine candidates are stable across edits. The top canvas draws the brush outline.

The CPU camera and vertex shader use the same yaw, pitch, focal length and camera distance. Picking traces the pointer ray from front to back and evaluates the same triangle diagonal used by the mesh. Foliage is ignored. A brush has an eight-unit radius and interpolates sparse pointer movements. Its influence follows distance travelled. The brush acts on the changing terrain, so overhead view is the most precise option for steep slopes.

The app redraws on demand. A camera move reuses the terrain buffer. Terrain edits rebuild the full mesh and lighting on the main thread once per requested frame. The software path is slower and can show jagged edges. Device pixel ratio is capped at 1.5 below 750 CSS pixels wide and 2 elsewhere. Profile on physical phones before increasing resolution.

### Adding terrain types

Start with a pure seeded generator returning the same grid shape. Register it in `terrains` with its surroundings key. A grassland or mountain preset also needs a matching distant landscape renderer. Move the island’s sea clamp, coastal material rules, brush boundary and picker surface policy behind the preset when adding the second environment. A UI toggle should regenerate with the selected type and clear incompatible undo history. Keep island tests passing and add seam tests for each new boundary.

## Validation

From this directory, run the suite with Node 22 or newer. No packages need to be installed.

```sh
node --test tests/relief.test.js
```

The first release passed seven tests including a sweep of 30 seeds. Browser checks covered perspective editing, top view, undo, regeneration, and layouts at 390 × 844 and 844 × 390. Multi-pointer behaviour was tested with synthetic events. Physical iOS and Android devices, Safari, Firefox and sustained mobile performance remain unverified.

Before each release, check the following manually.

- Orbit all the way around the island, tilt low, zoom out and inspect the water for a square edge.
- Sculpt near the coast, then inspect the same edit from overhead. Check undo, terrain reset and new island separately.
- Start a pinch with Raise selected. Confirm it leaves no accidental mound. Check portrait, landscape and safe areas on a phone.
- Serve both the standalone directory and the website root. Confirm relative imports work and the existing Playground links still open.

## Development plan

These are proposed increments. Keep each release usable on its own.

| Priority | Work | How to judge it |
| --- | --- | --- |
| Next | Improve the feel of editing. Try adjustable brush size, smoother strokes, better edge feedback, playful tool illustrations and clearer reset controls. Profile real phones. | A first-time visitor can carve a bay and recover a mistake comfortably on either input type. |
| Next | Increase island and vegetation variety. Try broken ridges, smaller satellite islands, slope-aware trees, varied clusters, rocks and softer coast transitions. | A fixed seed gallery shows clearly different silhouettes and stable vegetation after local edits. |
| Planned | Add grassland and mountain presets, a terrain selector and matching scenery beyond the editable area. | The same tools and views work across presets without visible seams. |
| Planned | Reintroduce rivers as a dedicated system. Separate water from elevation, use strokes as route guidance, solve downhill paths, handle basins and outlets, then rebuild banks and drainage after edits. | A river can reach the sea or form a lake, reacts predictably to a raised ridge and can be undone in one action. |
| Later | Explore topographic contours, artwork export, versioned seeds and local saves. | A saved landscape can be reopened and exported reproducibly. |
| Optional | Experiment with time of day, changing sky colours, moving shadows and subtle water motion. | Sky, terrain and water react consistently. A static mode remains available for lower-powered devices. |

## Keeping this README current

Update this file in the same change as any new feature, removal or architectural decision. Move completed work out of the plan, describe the actual behaviour and limitations, and record what was tested. Keep version, date, run instructions, controls, paths and integration notes aligned with the release. Separate proposed work from shipped features. When the generator changes, document whether old seeds reproduce previous worlds.
