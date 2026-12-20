/**
 * Chrome Web Store Packaging & Validation Script
 * Validates CWS criteria and packages LeetToGit into a clean, submission-ready .zip archive.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('--- Step 1: Validating Manifest & Assets for Chrome Web Store ---');

const manifestPath = path.join(__dirname, 'manifest.json');
if (!fs.existsSync(manifestPath)) {
  console.error('❌ manifest.json not found!');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

// 1. Manifest version
if (manifest.manifest_version !== 3) {
  console.error('❌ manifest_version must be 3 for Chrome Web Store!');
  process.exit(1);
}
console.log('✅ manifest_version: 3');

// 2. Short description <= 132 chars
if (!manifest.description || manifest.description.length > 132) {
  console.error(`❌ Manifest description exceeds 132 chars (${manifest.description ? manifest.description.length : 0})`);
  process.exit(1);
}
console.log(`✅ Manifest description: ${manifest.description.length}/132 chars ("${manifest.description}")`);

// 3. Version
console.log(`✅ Extension Version: ${manifest.version}`);

// 4. Validate Icons
['16', '48', '128'].forEach(size => {
  const iconRel = manifest.icons && manifest.icons[size];
  if (!iconRel || !fs.existsSync(path.join(__dirname, iconRel))) {
    console.error(`❌ Icon for size ${size} missing: ${iconRel}`);
    process.exit(1);
  }
});
console.log('✅ All icons (16, 48, 128) exist on disk');

// 5. Validate Content scripts
manifest.content_scripts.forEach(cs => {
  cs.js.forEach(script => {
    if (!fs.existsSync(path.join(__dirname, script))) {
      console.error(`❌ Content script missing: ${script}`);
      process.exit(1);
    }
  });
});
console.log('✅ All content scripts validated');

// 6. Validate Service Worker
if (!fs.existsSync(path.join(__dirname, manifest.background.service_worker))) {
  console.error('❌ Service worker missing!');
  process.exit(1);
}
console.log('✅ Background service worker validated');

// 7. Validate Platform Logos
const logoDir = path.join(__dirname, 'Plateform Logos');
if (!fs.existsSync(logoDir) || fs.readdirSync(logoDir).length < 9) {
  console.error('❌ Plateform Logos directory missing or incomplete!');
  process.exit(1);
}
console.log(`✅ Plateform Logos validated (${fs.readdirSync(logoDir).length} files)`);

console.log('\n--- Step 2: Creating Clean Staging Build ---');

const stagingDir = path.join(__dirname, 'dist-cws');
if (fs.existsSync(stagingDir)) {
  fs.rmSync(stagingDir, { recursive: true, force: true });
}
fs.mkdirSync(stagingDir, { recursive: true });

// Copy essential folders and files
const includeItems = [
  'manifest.json',
  'service-worker.js',
  'content',
  'icons',
  'lib',
  'Plateform Logos',
  'popup'
];

function copyRecursiveSync(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  if (isDirectory) {
    fs.mkdirSync(dest, { recursive: true });
    fs.readdirSync(src).forEach(childItemName => {
      copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}

includeItems.forEach(item => {
  const srcPath = path.join(__dirname, item);
  const destPath = path.join(stagingDir, item);
  if (fs.existsSync(srcPath)) {
    copyRecursiveSync(srcPath, destPath);
    console.log(`  + Packaged: ${item}`);
  } else {
    console.warn(`  ⚠️ Missing item: ${item}`);
  }
});

console.log('\n--- Step 3: Compressing into Chrome Web Store ZIP Archive ---');
const zipFileName = `LeetToGit-v${manifest.version}.zip`;
const zipFilePath = path.join(__dirname, zipFileName);

if (fs.existsSync(zipFilePath)) {
  fs.unlinkSync(zipFilePath);
}

try {
  if (process.platform === 'win32') {
    const psCmd = `powershell -NoProfile -Command "Compress-Archive -Path '${stagingDir}\\*' -DestinationPath '${zipFilePath}' -Force"`;
    execSync(psCmd, { stdio: 'inherit' });
  } else {
    execSync(`zip -r -q "${zipFilePath}" .`, { cwd: stagingDir, stdio: 'inherit' });
  }

  // Clean staging
  fs.rmSync(stagingDir, { recursive: true, force: true });

  const zipStats = fs.statSync(zipFilePath);
  const sizeKb = (zipStats.size / 1024).toFixed(1);
  console.log(`\n🎉 SUCCESS! Ready for Chrome Web Store:`);
  console.log(`  📦 Package: ${zipFileName}`);
  console.log(`  📊 Size: ${sizeKb} KB (${zipStats.size} bytes)`);
  console.log(`  📁 Location: ${zipFilePath}`);
} catch (err) {
  console.error('❌ Failed to create zip package:', err);
  process.exit(1);
}
