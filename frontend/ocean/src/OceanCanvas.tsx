import { useEffect, useRef } from "react";
import { createRenderer } from "./ocean/renderer";

/**
 * Hosts the vgpu FFT ocean on a full-size canvas. The renderer owns every GPU
 * resource and its own dispose path; this component only starts it and stops it.
 */
export function OceanCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = createRenderer({ canvas });
    renderer.ready.catch(() => {
      // No WebGPU adapter: tell the embedding page so it can show its fallback.
      window.parent?.postMessage({ type: "oceanUnavailable" }, "*");
    });
    return () => renderer.dispose();
  }, []);

  return <canvas ref={canvasRef} className="ocean-canvas" aria-label="Animated molten sand ocean" role="img" />;
}
