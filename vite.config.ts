import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  const buildTarget = process.env.BUILD_TARGET;
  const isUserTarget = buildTarget === 'user';
  const isAdminTarget = buildTarget === 'admin';

  const outDir = isUserTarget
    ? 'dist-user'
    : isAdminTarget
      ? 'dist-admin'
      : 'dist';

  const inputHtml = isUserTarget
    ? path.resolve(__dirname, 'user.html')
    : isAdminTarget
      ? path.resolve(__dirname, 'admin.html')
      : path.resolve(__dirname, 'index.html');

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into target outDir so root-relative URLs like
      // "/src/assets/images/..." still resolve in production & Capacitor builds,
      // and promotes target HTML (user.html/admin.html) to index.html for Android WebView.
      {
        name: 'prepare-target-bundle',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const resolvedOut = path.resolve(__dirname, outDir);
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(resolvedOut, 'src/assets');
          if (fs.existsSync(resolvedOut) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }

          if (isUserTarget || isAdminTarget) {
            const sourceHtml = path.resolve(
              resolvedOut,
              isUserTarget ? 'user.html' : 'admin.html'
            );
            const targetHtml = path.resolve(resolvedOut, 'index.html');
            if (fs.existsSync(sourceHtml)) {
              fs.renameSync(sourceHtml, targetHtml);
            }
          }
        },
      },
    ],
    build: {
      outDir,
      emptyOutDir: true,
      rollupOptions: {
        input: inputHtml,
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
