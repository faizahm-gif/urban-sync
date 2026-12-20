# Ocean viewer

The animated hero background on the Flutter home page: the vgpu "Particles ocean" example (`fft-ocean`, revision `072c4873…`) recoloured as molten sand. It is WebGPU only. Flutter shows it in an iframe on web and falls back to a static illustration when the browser has no WebGPU adapter.

## Build

```bash
npm install
npm run build   # type-checks, then writes ../urban_sync_flutter/web/ocean/
```

Rebuild after any change here. Flutter serves `web/ocean/` at `/ocean/` and copies it into `flutter build web`. `npm run dev` runs the viewer on its own.

## What differs from upstream

`src/ocean/` is the example source, unchanged except for:

- `particles.wgsl`: `moltenRamp` maps wave height (`crest`) and fresnel onto the palette `#0B0101 #380101 #B13006 #D86106 #EA7E05 #F69B09 #FAB31F`, in linear light. A small golden glow is added to high crests.
- `tuning.ts`: `oceanColor`, `neonColor` and `foamColor` use palette colours, and bloom `strength` is 0.12 instead of 0.08.

The FFT simulation, compute passes, particle buffers, camera, bloom chain and dispose logic are the original code. `src/OceanCanvas.tsx` is the example's `index.tsx` with one addition: it posts `{type: "oceanUnavailable"}` to the parent page if WebGPU fails to start.

The example could not be pulled with `npx vgpu examples pull` on Windows (`Safe destination storage is unsupported on win32`). The files were fetched one at a time with `npx vgpu examples cat fft-ocean <file>` instead.
