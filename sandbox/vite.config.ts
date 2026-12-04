import { defineConfig } from 'vite';

export default defineConfig({
  resolve: {
    // three.js addons (OrbitControls etc.) import from bare 'three'. Point that at the
    // WebGPU build so the page loads a single copy of three.js instead of two.
    alias: [{ find: /^three$/, replacement: 'three/webgpu' }],
  },
  // three.js's WebGPU build is ~820 kB minified on its own; that's expected for a sandbox.
  build: { chunkSizeWarningLimit: 1000 },
});
