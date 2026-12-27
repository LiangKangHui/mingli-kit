import { defineConfig } from 'tsup';

export default defineConfig([
  {
    entry: { index: 'src/index.ts', lite: 'src/compat-lite.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    clean: true,
    sourcemap: true,
  },
  {
    entry: { mcp: 'src/mcp.ts' },
    format: ['esm'],
    banner: { js: '#!/usr/bin/env node' },
  },
]);
