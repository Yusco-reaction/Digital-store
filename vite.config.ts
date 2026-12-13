import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import {normalizeEnvValue, normalizeSupabaseUrl} from './src/utils/supabaseEnv.ts';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const resolvedSupabaseUrl = normalizeSupabaseUrl(
    process.env.VITE_SUPABASE_URL ||
      process.env.SUPABASE_URL ||
      env.VITE_SUPABASE_URL ||
      env.SUPABASE_URL ||
      'https://ueknctulphuprokpmlla.supabase.co'
  );
  const resolvedSupabaseKey = normalizeEnvValue(
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.SUPABASE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      env.VITE_SUPABASE_ANON_KEY ||
      env.VITE_SUPABASE_KEY ||
      env.SUPABASE_PUBLISHABLE_KEY ||
      env.SUPABASE_ANON_KEY ||
      env.SUPABASE_KEY ||
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      ''
  );

  const buildTarget = process.env.BUILD_TARGET;
  const outDirName =
    buildTarget === 'user'
      ? 'dist-user'
      : buildTarget === 'admin'
        ? 'dist-admin'
        : 'dist';
  const entryHtml =
    buildTarget === 'user'
      ? path.resolve(import.meta.dirname, 'user.html')
      : buildTarget === 'admin'
        ? path.resolve(import.meta.dirname, 'admin.html')
        : path.resolve(import.meta.dirname, 'index.html');

  return {
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(resolvedSupabaseUrl),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(resolvedSupabaseKey),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into the active build output directory and normalizes
      // user.html / admin.html to index.html for independent static deployments.
      {
        name: 'copy-unbundled-src-assets-and-entry',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, outDirName);
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          if (buildTarget === 'user' || buildTarget === 'admin') {
            const generatedHtml = path.resolve(distDir, `${buildTarget}.html`);
            const targetIndexHtml = path.resolve(distDir, 'index.html');
            if (fs.existsSync(generatedHtml)) {
              fs.renameSync(generatedHtml, targetIndexHtml);
            }
          }
        },
      },
    ],
    build: {
      outDir: outDirName,
      emptyOutDir: true,
      rolldownOptions: {
        input: entryHtml,
        output: {
          codeSplitting: {
            groups: [
              {name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)/},
              {name: 'vendor-supabase', test: /node_modules[\\/]@supabase/},
              {name: 'vendor-motion', test: /node_modules[\\/](motion|framer-motion)/},
              {name: 'vendor-icons', test: /node_modules[\\/]lucide-react/},
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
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
