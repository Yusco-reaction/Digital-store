import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const TARGETS = {
  user: {
    appId: 'com.digitalsoko.user',
    appName: 'DigitalSoko',
    webDir: 'dist-user',
    apkFilename: 'digitalsoko-user-portal.apk',
  },
  admin: {
    appId: 'com.digitalsoko.admin',
    appName: 'DigitalSoko Admin',
    webDir: 'dist-admin',
    apkFilename: 'digitalsoko-admin-dashboard.apk',
  },
};

const targetArg = process.argv[2];
const shouldSync = process.argv.includes('--sync');

if (targetArg !== 'user' && targetArg !== 'admin') {
  console.error('Usage: node scripts/prepare-capacitor.mjs <user|admin> [--sync]');
  process.exit(1);
}

const rootDir = process.cwd();
const spec = TARGETS[targetArg];
const configPath = path.join(rootDir, 'capacitor.config.json');

const capacitorConfig = {
  appId: spec.appId,
  appName: spec.appName,
  webDir: spec.webDir,
  server: {
    androidScheme: 'https',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'LIGHT',
      backgroundColor: '#FFFFFF',
    },
  },
};

fs.writeFileSync(configPath, `${JSON.stringify(capacitorConfig, null, 2)}\n`, 'utf8');
console.log(`Wrote capacitor.config.json for ${spec.appName} (${spec.appId})`);

if (!shouldSync) {
  process.exit(0);
}

const webIndexPath = path.join(rootDir, spec.webDir, 'index.html');
if (!fs.existsSync(webIndexPath)) {
  console.error(`Missing built web entry at ${webIndexPath}. Run build:${targetArg} first.`);
  process.exit(1);
}

const androidDir = path.join(rootDir, 'android');
if (fs.existsSync(androidDir)) {
  fs.rmSync(androidDir, { recursive: true, force: true });
}

execFileSync('npx', ['cap', 'add', 'android'], { stdio: 'inherit' });

// Patch AndroidManifest.xml with network state permission, keyboard resize, and intent queries
const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  if (!manifest.includes('android:windowSoftInputMode')) {
    manifest = manifest.replace(
      'android:exported="true"',
      'android:exported="true"\n            android:windowSoftInputMode="adjustResize"'
    );
  }

  if (!manifest.includes('ACCESS_NETWORK_STATE')) {
    manifest = manifest.replace(
      '<uses-permission android:name="android.permission.INTERNET" />',
      '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />'
    );
  }

  if (!manifest.includes('<queries>')) {
    const queriesBlock = `    <queries>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="https" />
        </intent>
        <intent>
            <action android:name="android.intent.action.DIAL" />
            <data android:scheme="tel" />
        </intent>
        <intent>
            <action android:name="android.intent.action.SENDTO" />
            <data android:scheme="mailto" />
        </intent>
        <package android:name="com.whatsapp" />
    </queries>
</manifest>`;
    manifest = manifest.replace('</manifest>', queriesBlock);
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

// Keep release builds predictable and fast without R8 stripping Capacitor web bridges
const appGradlePath = path.join(androidDir, 'app/build.gradle');
if (fs.existsSync(appGradlePath)) {
  let gradleContent = fs.readFileSync(appGradlePath, 'utf8');
  gradleContent = gradleContent.replace('minifyEnabled true', 'minifyEnabled false');
  fs.writeFileSync(appGradlePath, gradleContent, 'utf8');
}

// Apply brand launcher background color if present
const icBgPath = path.join(androidDir, 'app/src/main/res/values/ic_launcher_background.xml');
if (fs.existsSync(icBgPath)) {
  fs.writeFileSync(
    icBgPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <color name="ic_launcher_background">#7A1424</color>\n</resources>\n`,
    'utf8'
  );
}

// Generate branded Android mipmap icons from the existing app logo when ImageMagick is available
const logoSource = path.join(rootDir, 'public/assets/aistudio/ibnn-01_5af6da26.png');
if (fs.existsSync(logoSource)) {
  const densities = [
    { dir: 'mipmap-mdpi', size: 48, fgSize: 108 },
    { dir: 'mipmap-hdpi', size: 72, fgSize: 162 },
    { dir: 'mipmap-xhdpi', size: 96, fgSize: 216 },
    { dir: 'mipmap-xxhdpi', size: 144, fgSize: 324 },
    { dir: 'mipmap-xxxhdpi', size: 192, fgSize: 432 },
  ];

  let convertBin = null;
  for (const candidate of ['magick', 'convert']) {
    try {
      execFileSync(candidate, ['-version'], { stdio: 'ignore' });
      convertBin = candidate;
      break;
    } catch {
      // Try next binary
    }
  }

  if (convertBin) {
    for (const d of densities) {
      const targetDir = path.join(androidDir, 'app/src/main/res', d.dir);
      if (!fs.existsSync(targetDir)) continue;
      const innerSize = Math.round(d.size * 0.72);
      const fgInnerSize = Math.round(d.fgSize * 0.56);

      try {
        execFileSync(
          convertBin,
          [
            '-size',
            `${d.size}x${d.size}`,
            'xc:#7A1424',
            '(',
            logoSource,
            '-resize',
            `${innerSize}x${innerSize}`,
            ')',
            '-gravity',
            'center',
            '-composite',
            path.join(targetDir, 'ic_launcher.png'),
          ],
          { stdio: 'ignore' }
        );
        fs.copyFileSync(
          path.join(targetDir, 'ic_launcher.png'),
          path.join(targetDir, 'ic_launcher_round.png')
        );
        execFileSync(
          convertBin,
          [
            '-size',
            `${d.fgSize}x${d.fgSize}`,
            'xc:none',
            '(',
            logoSource,
            '-resize',
            `${fgInnerSize}x${fgInnerSize}`,
            ')',
            '-gravity',
            'center',
            '-composite',
            path.join(targetDir, 'ic_launcher_foreground.png'),
          ],
          { stdio: 'ignore' }
        );
      } catch {
        // Keep template icon if resizing fails
      }
    }
  }
}

execFileSync('npx', ['cap', 'sync', 'android'], { stdio: 'inherit' });
console.log(`Capacitor Android project ready for ${spec.appName} (${spec.appId})`);
