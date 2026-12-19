import react from "@vitejs/plugin-react";
import { wgslVitePlugin } from "@vgpu/wgsl/loader-vite";
import { defineConfig } from "vite";

// Built straight into the Flutter web folder, so Flutter serves the viewer at /ocean/.
// Relative base keeps the asset paths valid under any Flutter base href.
export default defineConfig({
  base: "./",
  plugins: [wgslVitePlugin(), react()],
  build: {
    outDir: "../urban_sync_flutter/web/ocean",
    emptyOutDir: true,
  },
});
