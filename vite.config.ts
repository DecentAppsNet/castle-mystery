/* This module configures Vite development, builds, and Vitest execution.
  If this module grows beyond 500 lines of code, read the "Refactoring Large Modules" section in CONTRIBUTING.md before making changes. */

import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function caseSensitiveImportsPlugin():Plugin {
  let root:string;
  const entriesByDirectory = new Map<string, Set<string>>();

  return {
    name: 'case-sensitive-imports',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      root = config.root;
    },
    buildStart() {
      entriesByDirectory.clear();
    },
    async resolveId(source, importer, options) {
      if (!importer || (!source.startsWith('.') && !path.isAbsolute(source))) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf:true });
      if (!resolved || resolved.external) return resolved;

      const requestedPath = source.split(/[?#]/, 1)[0];
      const resolvedPath = resolved.id.split(/[?#]/, 1)[0];
      const candidates = [resolvedPath];
      const explicitPath = path.resolve(path.dirname(importer.split(/[?#]/, 1)[0]), requestedPath);
      if (explicitPath !== resolvedPath && fs.existsSync(explicitPath)) candidates.push(explicitPath);

      for (const candidate of candidates) {
        if (!path.isAbsolute(candidate)) continue;
        const relativePath = path.relative(root, candidate);
        const segments = relativePath.split(path.sep);
        if (segments[0] === '..' || path.isAbsolute(relativePath) || segments.includes('node_modules')) continue;

        let directory = root;
        for (const segment of segments) {
          let entries = entriesByDirectory.get(directory);
          if (!entries) {
            entries = new Set(fs.readdirSync(directory));
            entriesByDirectory.set(directory, entries);
          }
          if (!entries.has(segment)) {
            const actualName = [...entries].find(entry => entry.toLowerCase() === segment.toLowerCase());
            if (actualName) this.error(`Import ${JSON.stringify(source)} in ${importer} has incorrect casing: ${JSON.stringify(segment)} should be ${JSON.stringify(actualName)}.`);
            break;
          }
          directory = path.join(directory, segment);
        }
      }
      return resolved;
    }
  };
}

// `npm run dev-gen` only: serve a JSON list of the flat _gen.*.md candidate levels under
// public/levels/ so the app can show them (prefixed "(GEN) ") in the level selector for manual
// verification. Read fresh per request, so a newly generated candidate appears on a browser refresh
// without restarting the dev server. The files are served by Vite's normal public-dir handling at
// /levels/_gen.<file> — flat (no subdirectory) so they round-trip through the app's filename-based
// level loader. Registered only when mode === 'dev-gen' (see plugins below), so plain `npm run dev`
// and production builds never expose them.
function genLevelsIndexPlugin():Plugin {
  return {
    name: 'gen-levels-index',
    configureServer(server:ViteDevServer) {
      server.middlewares.use('/levels/_gen-index.json', (_req, res) => {
        const levelsDir = path.resolve(process.cwd(), 'public/levels');
        let filenames:string[] = [];
        try { filenames = fs.readdirSync(levelsDir).filter(name => name.startsWith('_gen.') && name.endsWith('.md')); } catch { /* no levels dir */ }
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(filenames));
      });
    }
  };
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    base: './',
    plugins: [caseSensitiveImportsPlugin(), react(), ...(mode === 'dev-gen' ? [genLevelsIndexPlugin()] : [])],
    css: {
      modules: {
        scopeBehaviour: 'local',
      }
    },
    server: { port: 3000 },
    resolve: {
      alias: { '@': '/src', '@public': '/public' }
    },
    build: { 
      sourcemap: true, 
      chunkSizeWarningLimit: 7000,
    },
    test: {
      include: ['src/**/*.test.ts'],
      environment: 'node',
      globals: true,
      coverage: {
        exclude: [
          '**/*.tsx',
          '**/interactions/**'
        ]
      }
    }
  };
});
