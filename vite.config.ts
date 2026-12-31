import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { readFileSync, realpathSync } from 'node:fs';
import path from 'path';
import { build as viteBuild, defineConfig } from 'vite';
import electron from 'vite-plugin-electron/simple';
import { electronDevServerUrl } from './scripts/dev-server-url.mjs';

const { version: appVersion } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string };

// The repository can be opened through a directory junction (C:\CyberGems -> E:\CyberGems).
// Vite resolves modules through the real path while the dev server root can keep the
// junction path, so both spellings must stay in the fs allowlist or index.html is denied
// and the renderer loads a blank window.
const launchRoot = path.resolve(process.cwd());
const projectRoot = realpathSync(process.cwd());
const workspaceRoots = [...new Set([
  launchRoot,
  projectRoot,
  __dirname,
  realpathSync(__dirname),
].map((dir) => path.resolve(dir)))];

export default defineConfig(({ command }) => ({
  // Rollup resolves build modules to the real path, so pin the build root there:
  // otherwise path.relative(root, entry) returns an absolute drive path and HTML
  // emission fails. Development keeps the launch root so Vite's dep optimizer
  // resolves the same junction paths the renderer requests.
  root: command === 'build' ? projectRoot : launchRoot,
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  build: {
    rollupOptions: {
      input: {
        launcher: path.resolve(projectRoot, 'index.html'),
        toast: path.resolve(projectRoot, 'cyberbot-toast.html'),
        desktopCyberBot: path.resolve(projectRoot, 'cyberbot-desktop.html'),
      },
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('node_modules/@xterm')) return 'xterm';
          if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) return 'motion';
          if (/node_modules[\\/](react|react-dom|scheduler)([\\/]|$)/.test(id)) return 'react';
          if (/node_modules[\\/]lucide-react([\\/]|$)/.test(id)) return 'icons';
          return 'vendor';
        },
      },
    },
  },
  plugins: [
    {
      name: 'production-csp',
      transformIndexHtml(html, context) {
        // The dev server needs the inline React refresh preamble and the HMR socket.
        if (context.server) return html;
        if (/cyberbot-(toast|desktop)\.html$/.test(context.filename)) {
          const policy = html.replace("script-src 'self' 'unsafe-inline';", "script-src 'self';");
          if (policy === html) throw new Error(`Could not tighten script-src for ${context.filename}`);
          return policy;
        }
        if (/[\\/]index\.html$/.test(context.filename)) {
          // Main window policy: bundled scripts only, inline styles because the UI
          // sets style attributes, data/blob/local-resource sources for app icons,
          // previews and cached wallpapers. local-resource is allowlisted by the
          // main process and must not bypass CSP.
          const policy = [
            "default-src 'self'",
            "script-src 'self'",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: blob: local-resource:",
            "font-src 'self' data:",
            "media-src 'self' data: blob:",
            "connect-src 'self'",
            "object-src 'none'",
            "base-uri 'none'",
            "frame-src 'none'",
          ].join('; ');
          const injected = html.replace(
            '<meta charset="UTF-8" />',
            `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
          );
          if (injected === html) throw new Error('Could not inject the production CSP into index.html');
          return injected;
        }
        return html;
      },
    },
    react(),
    tailwindcss(),
    electron({
      main: {
        entry: 'electron/main.ts',
        onstart({ startup }) {
          return startup(undefined, {
            env: { ...process.env, VITE_DEV_SERVER_URL: electronDevServerUrl(process.env.VITE_DEV_SERVER_URL) },
          });
        },
        vite: {
          plugins: [{
            name: 'build-search-worker',
            async buildStart() {
              await viteBuild({
                configFile: false,
                publicDir: false,
                logLevel: 'warn',
                resolve: {
                  conditions: ['node'],
                  mainFields: ['module', 'jsnext:main', 'jsnext'],
                },
                build: {
                  outDir: path.resolve(__dirname, 'dist-electron'),
                  emptyOutDir: false,
                  minify: false,
                  lib: {
                    entry: path.resolve(__dirname, 'electron/search-worker.ts'),
                    formats: ['cjs'],
                    fileName: () => 'search-worker.cjs',
                  },
                  rollupOptions: {
                    external: ['node:fs', 'node:os', 'node:path'],
                  },
                },
              });
            },
          }],
          build: {
            rollupOptions: {
              external: ['electron-updater', 'builder-util-runtime', 'node-pty'],
            },
          },
        },
      },
      preload: {
        input: 'electron/preload.ts',
      },
      renderer: {},
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    fs: {
      allow: workspaceRoots,
    },
    // Installer output contains executables that Windows can lock while packaging.
    watch: { ignored: ['**/release/**'] },
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    hmr: process.env.DISABLE_HMR !== 'true',
  },
}));
