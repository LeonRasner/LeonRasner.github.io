# Relief

**0.2.0 · 1 January 2027 · Island generation, vegetation and editing tools**

A small, client-side landscape editor for Leon Rasner’s Playground. Generate an island, turn it around and sculpt the coast. As the ground changes, the same rules that planted the forest decide which trees can stay.

## Run locally

Open the directory containing this README in VS Code and use Live Server. Alternatively, serve the folder with Python.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000/). On Windows the Python launcher also supports `py -m http.server 8000 --bind 127.0.0.1`. Serve over HTTP because browsers can block JavaScript module imports when opening the HTML directly from disk.

No installation, build, backend or third-party library is needed. The standalone app includes its own display font, navigation styles and tool artwork. Navigation leaves the app for the public website. Code, world data and rendering run locally. Node is optional for tests and thumbnail generation.

## What changed since 0.1.0

- Island generation now starts from a random seed. Five landforms and four vegetation palettes replace the single ridge and pine model. Each seed also produces a short island name.
- The build area is now a square with three sizes. The default has 192 cells per side. The previous version allowed editing within a disc about 137 cells across.
- The logo has been removed. The header uses the same navigation as Sandbox. New island names, pixel lettering, illustrated tools and a compact help panel give the editor its own character.
- The separate Playground patch promotes Relief and Sandbox to the first row and adds context to all five experiments. The public website has not been changed.

**Seed compatibility** is scoped to the generator version and build area. A seed from 0.1.0 produces a different landscape in this release. The seed recreates the starting state only. It does not contain your edits.

## Try it

Select the line below the island name to open **Island settings**. Enter a seed from 1 to 999999, select a build area and press Generate. At medium size, these five seeds are useful for comparing landforms.

| Seed | Island | Landform | Vegetation |
| --- | --- | --- | --- |
| 13 | Mossholm | Alpine ridge | Evergreen |
| 7 | Silverreach | Caldera | Spring |
| 17 | Willowcliff | Archipelago | Autumn |
| 2 | Sunwood | Highlands | Evergreen |
| 4 | Ravenhaven | Twin peaks | Summer |

Try seed 7 from above to see the central basin. Use Lower to cut through the rim. Use Raise near the shore and watch the new slopes gain or lose trees. The dashed square appears only as the brush approaches the boundary.

### Controls

| Action | Mouse | Touch |
| --- | --- | --- |
| Turn and tilt | Drag with Orbit | Drag with one finger |
| Raise or lower terrain | Click to stamp, drag to draw | Tap or draw with one finger |
| Move the camera while editing | Right-drag or Shift-drag | Move two fingers together in perspective |
| Zoom | Wheel or plus and minus buttons | Pinch or use the buttons |
| Toggle top view | Layers button | Same |
| Reset camera | Corners button | Same |
| Undo a stroke or reset | Back arrow | Same |
| Restore the original landscape | Circular arrow | Same |
| Change seed or size | Select the seed beside the pencil | Same |
| Read the guide | Question mark | Same |

- Hints below the toolbar change after the first rotation and with the selected tool. Compact landscape layouts keep the question mark and hide the hint line.
- Top view is orthographic and aligned with the build area. Switching views resets zoom. Pinching overhead keeps this view. Orbiting with one finger or a mouse drag returns to perspective.
- A second pointer cancels the tentative stroke before pinch zoom. Lift both fingers before starting a new stroke.
- Both views share one heightmap. Up to 24 earlier states are held in memory. Undo can reverse Restore. New island, Generate, reload and navigation discard the edit history. There is no redo or persistent save.
- New island keeps the selected area and looks for a different landform and palette. Reload starts at medium size. Switching area regenerates the island. It does not resize an edited map in place.

## Website integration

The archive mirrors `LeonRasner/LeonRasner.github.io`. Copy the whole `projects/relief/` directory into the website repository. The folder is also a standalone workspace. It contains no nested repository, private hosting configuration or credentials.

The app works at `/projects/relief/` without editing other pages. At this path, Relief loads the host’s `/css/fonts.css` and `/css/nav.css` and uses local root-relative navigation links. When served separately at the root, it uses the bundled navigation stylesheet and links to leonrasner.com.

### Optional featured Playground layout

Choose **one** patch from the website root. Both produce the same final `projects/index.html`. Neither touches the other games or the site’s shared CSS.

For the WebLIVE page checked on 1 January 2027, with Sandbox as the first entry and no Relief tile yet, run

```sh
git apply --check projects/relief/integration/playground.patch
git apply projects/relief/integration/playground.patch
```

If the old 0.1.0 tile patch was already applied, use this pair instead.

```sh
git apply --check projects/relief/integration/from-0.1.0.patch
git apply projects/relief/integration/from-0.1.0.patch
```

If the check fails, compare the local listing with the patch before merging any changes. The new listing uses `.experiments` and links to `/projects/relief/integration/playground.css`. Keep that stylesheet and the included thumbnail with the project. Verify both the listing and the editor on a local server from the website root before committing.

The two featured projects sit above the three smaller experiments on desktop. On narrow screens the two large previews stack above compact entries. The existing Sandbox artwork stays in place. Relief’s thumbnail comes from the same terrain engine and low-poly trees as the live app.

## Code map

| Path | Responsibility |
| --- | --- |
| `index.html`, `style.css` | Website toolbar, canvas stack, editing controls, hints, settings and help |
| `assets/`, `island.svg` | Original Relief Block lettering, SVG tools, navigation fallback, thumbnail and favicon |
| `src/main.js` | World and camera state, input wiring, undo history, dialogs, resize and animation frames |
| `src/controls.js` | Canvas-local pointer coordinates, single and multi-pointer gestures, capture and cancellation |
| `src/world/terrain.js` | Grid utilities, seed hashing, value noise, island identity, terrain registry and five landforms |
| `src/world/seeds.js` | Random startup and contrast between successive islands |
| `src/world/vegetation.js` | Palettes, cached planting candidates and tree suitability |
| `src/world/sculpt.js` | Square boundary, elevation taper and stroke resampling |
| `src/render/camera.js` | Perspective and orthographic projection, sea-plane intersection and terrain picking |
| `src/render/overlay.js` | Brush cursor and distance-based boundary guide |
| `src/render/mesh.js`, `src/render/trees.js` | Terrain lighting, shoreline, tree geometry and shadows |
| `src/render/environment.js` | Procedural daytime sky, sun, clouds, sea and horizon fog |
| `src/render/renderer.js` | WebGL shader and buffer management, plus a software fallback |
| `tests/relief.test.js` | Generation, mesh, camera, brush, vegetation and gesture regression tests |
| `tools/thumbnail.js` | Offline rendering of the Playground thumbnail with Node |
| `integration/` | Two alternative listing patches and the CSS for that page only |

### Terrain

The world uses a row-major Float32Array with 241 × 241 samples. The centre is (120, 120). A single sample stores elevation relative to sea level. The square working area is centred inside this storage. Small, medium and large give 144, 192 and 232 cells per side. All use the same nine-unit brush radius and camera framing relative to the selected size. Larger areas give finer relative control.

The seed determines the name, landform, vegetation palette, orientation and noise. A warped coordinate field feeds a ridge, ring, cluster of islands, broad rolling hills or paired peaks. The resulting signed coastal elevation and relief weight are combined with value noise and ridged detail. Some islands can join or split depending on the seed. Profile names describe the generation rule rather than a guaranteed count of connected landmasses.

The terrain blends to the seabed before the square edge. The final eight units on each side taper brush strength and maximum attainable elevation. Near the outer edge, progressively less land can be raised. The guide fades in over about 24 units inside the boundary and fades out over 10 units outside. The camera can see far beyond this limit. Only the island and shallow water use world geometry. Deep water, fog and sky fill the rest of the frame.

### Vegetation

Candidate sites come from a jittered grid and two scales of forest noise. The planting pass assigns height, colour, density, slope tolerance and tree preference before reading the terrain. Each terrain edit rechecks local elevation and slope against the same sites. Existing trees elsewhere retain their position and identity. Higher slopes favour conifers, steep or submerged sites stay bare, and the lowlands can carry deciduous groves. Tree growth is instantaneous. Seasonal palettes are fixed for the seed, with no passage of time.

### Rendering and performance

The app draws on demand. A background canvas supplies a procedural skybox effect. The middle canvas renders an interleaved stream of triangle positions, RGB and opacity. The top canvas draws the brush and boundary. Picking traces the camera ray against the same triangle diagonal and sea clamp as the mesh. It ignores trees. A top view gives the most precise control on steep terrain.

Camera changes reuse the existing geometry. The renderer caches planting sites per world and reuses vertex storage within a world. Sculpting still rebuilds terrain shading and geometry on the main thread once per requested frame. Large areas and dense forests are more expensive. The software renderer works when a WebGL context is unavailable but can show jagged edges and slower interaction. Device pixel ratio is capped at 1.5 below 750 CSS pixels wide and 2 elsewhere.

The horizon is an approximation. Wave highlights are static. Only the island environment is available. The project still has no flowing water, rainfall, erosion, caves or overhangs.

## Validation

Run from the Relief folder with Node 22.2 or newer. No packages need to be installed.

```sh
node --test tests/relief.test.js
```

To regenerate the 320 × 176 transparent Playground thumbnail from seed 17, run

```sh
node tools/thumbnail.js
```

The 12 tests cover reproducible generation, submerged edges across 30 seeds and three sizes, repeated edits, stroke interpolation, camera projection and picking, deterministic mesh output, pointer cancellation, random seed variation, invalid settings, boundary fading, vegetation stability and corner editing.

Desktop Chromium checks included random generation, entering a specific seed, selecting the large area, top view, the boundary guide, sculpting, help and the patched Playground link. The editor was checked at phone-sized portrait and landscape viewports. Touch gestures were tested through synthetic pointer events. Physical iOS and Android devices, Safari, Firefox and sustained mobile performance remain unverified.

## Roadmap

The order below is a working plan. Each increment should leave the editor useful on its own.

| Stage | Planned work | Acceptance check |
| --- | --- | --- |
| Next · Editing and performance | Profile real phones. Reduce allocation and unnecessary mesh work, add adjustable brush size and strength, and refine the tutorial with prompts that disappear as the visitor learns. | Carving a channel stays responsive on a dense map. A first-time visitor can turn, zoom, edit and undo without a blocking introduction. |
| Next · Sky and time | Generate sky variations from a separate seed. Offer clear, hazy and overcast skies, a time slider, play/pause, speed and a static option. Drive the sun, ambient light, terrain shadows and ocean highlights from one clock. | The same edited island can move from dawn to night without regeneration. Changing the sky leaves elevation, vegetation and undo history intact. |
| Planned · Terrain families | Add selectable grasslands and mountain ranges alongside islands. Separate environment-specific edge blending, distant scenery, picking and surface materials from the current sea clamp. | All tools work across terrain families without a visible square when the guide is off. |
| Planned · Living scenery | Vary crown shapes, add shrubs, rock outcrops and meadow details. Explore subtle wind and water animation with reduced-motion support. | Stable details make landscapes recognizable from both views while preserving the editing frame rate. |
| Planned · Hydrology | Reintroduce rivers as a dedicated system. Separate water depth from elevation, use strokes to guide downhill routes, handle lakes and outlets, and respond to terrain edits. | A drawn river reaches the sea or a basin. A new ridge alters drainage and one undo restores the prior state. |
| Later · Persistence and cartography | Version seeds and generators, save edits locally, add shareable configurations, contours and artwork export. | A saved landscape reopens consistently and can be exported from a clean map view. |

## Keeping this README current

With every release, update the version, date, run instructions, controls, limitations, module map, tests and integration paths in the same change as the code. State whether older seeds reproduce their previous worlds. Move completed items out of the roadmap and record any checks still needed. Before a release, try the example seeds in both views, test the boundary and pinch cancellation, then check the standalone page and the integrated Playground layout.
