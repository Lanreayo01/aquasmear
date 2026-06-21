# AquaSmearLab

Parametric water-smear document degradation simulator — built for document image
processing research, OCR robustness testing, and digital preservation studies.

Runs entirely in the browser. No backend, no uploads leave your machine.

## Stack

- React 19 + TypeScript (strict, no `any`)
- Vite 8
- React Konva — interactive ROI selection (rectangle / circle / polygon)
- Web Workers — the degradation pipeline runs off the main thread
- papaparse — CSV export
- jsPDF + html2canvas — PDF report generation

## Getting started

```bash
npm install
npm run dev
```

Open the printed `localhost` URL. To produce a production build:

```bash
npm run build
npm run preview
```

## Using it

1. **Upload** a PNG/JPG document (left sidebar → "Choose Image", or drag-and-drop
   anywhere in the workspace).
2. **Select a tool** (Rect / Circle / Polygon) and draw one or more ROIs directly
   on the image — only those regions will be degraded. Switch to **Select** to
   move, resize, rotate, or delete a region (`Delete` key also removes the
   selected ROI).
3. **Tune parameters** in the right sidebar: water intensity, exposure time,
   smear direction (with a live direction arrow), blur type/strength, diffusion
   radius, ink loss, contrast loss, opacity, and randomness. Toggle individual
   channels on/off to isolate their effect, or load a **preset** from the top
   bar (Light Splash / Soaked Archive / Flood Streak).
4. Click **Run Simulation**. The 12-step pipeline (mask → intensity map →
   Perlin noise → flow field → displacement → diffusion → Gaussian/motion blur
   → contrast → saturation → ink fade → blend) executes in a Web Worker and
   typically completes in well under a second for normal document sizes.
5. Inspect results: degraded output, switchable difference map (absolute /
   heatmap / overlay), and a draggable before/after comparison slider.
6. **Export**: original/mask/degraded/diff as PNG, metrics as CSV, or a full
   PDF report with images, parameters, and quality scores. **Save/Load Project**
   stores parameters, ROIs, and the source image in a single JSON file so you
   can resume a session later.

## Keyboard shortcuts

- `Ctrl/Cmd + Z` — undo
- `Ctrl/Cmd + Y` (or `Ctrl/Cmd + Shift + Z`) — redo
- `Delete` — remove the selected ROI

## Project structure

```
src/
  algorithms/   perlin noise, blur kernels, the 12-step degradation pipeline
  canvas/       ROI mask rasterization, difference-map rendering
  components/   UI panels (sidebars, workspace, sliders, before/after, etc.)
  hooks/        history (undo/redo), main orchestration hook
  metrics/      PSNR / SSIM / MSE / RMSE
  types/        shared TypeScript interfaces
  utils/        image I/O, exporters (PNG/CSV/PDF), presets
  workers/      Web Worker wrapper around the degradation pipeline
```

## Notes on the algorithm

Degradation strength at every pixel is driven by an intensity map = ROI mask ×
water intensity × exposure factor. Pixel displacement follows a directional
flow field (smear angle, jittered by seeded Perlin noise so boundaries stay
irregular instead of looking like a uniform filter), followed by weighted
random diffusion (ink bleeding), Gaussian or motion blur feathered to the ROI
edge, contrast/saturation reduction, and ink fade toward paper-white — then the
degraded region is alpha-blended back into the untouched original.
