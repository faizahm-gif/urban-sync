import { useEffect, useRef, useState } from "react";
import { createRenderer } from "./ocean/renderer";

/**
 * Full-page animated molten-sand ocean behind the landing page (vgpu FFT ocean, WebGPU only).
 * Without a WebGPU adapter the canvas is hidden and the theme's gradient background shows instead.
 */
export function OceanBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = createRenderer({ canvas });
    renderer.ready.catch(() => setUnavailable(true));
    return () => renderer.dispose();
  }, []);

  if (unavailable) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 block h-full w-full bg-molten-950"
    />
  );
}
