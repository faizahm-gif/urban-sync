/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { wgslVitePlugin } from "@vgpu/wgsl/loader-vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");

  return {
    plugins: [wgslVitePlugin(), react(), tailwindcss()],
    // The map page is lazy-loaded, so MapLibre would otherwise be found (and re-bundled) only on the first visit.
    optimizeDeps: { include: ["maplibre-gl"] },
    server: {
      proxy: env.API_PROXY_TARGET ? { "/api": env.API_PROXY_TARGET } : undefined,
    },
    test: {
      environment: "jsdom",
      setupFiles: "./src/test/setup.ts",
      css: false,
    },
  };
});
