// Hook electron-builder:
// 1. Menyalin server Next.js standalone ke resources/server
// 2. Menanamkan icon.ico ke file .exe menggunakan rcedit lokal (tanpa perlu unduh winCodeSign)
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

exports.default = async function afterPack(context) {
  const rootDir = path.join(__dirname, '..');
  const src = path.join(rootDir, 'build', 'server');
  const dst = path.join(context.appOutDir, 'resources', 'server');
  if (!fs.existsSync(path.join(src, 'server.js'))) {
    throw new Error('build/server belum disiapkan. Jalankan: npm run prepare:server');
  }
  fs.rmSync(dst, { recursive: true, force: true });
  fs.cpSync(src, dst, { recursive: true, dereference: true });
  console.log(`  • afterPack: server disalin ke ${dst}`);

  const rcedit = path.join(rootDir, 'node_modules', 'electron-winstaller', 'vendor', 'rcedit.exe');
  const iconPath = path.join(rootDir, 'icon.ico');
  const exeName = `${context.packager.appInfo.productFilename}.exe`;
  const exePath = path.join(context.appOutDir, exeName);

  if (fs.existsSync(rcedit) && fs.existsSync(iconPath) && fs.existsSync(exePath)) {
    execFileSync(rcedit, [
      exePath,
      '--set-icon',
      iconPath,
      '--set-version-string',
      'ProductName',
      context.packager.appInfo.productName,
      '--set-version-string',
      'FileDescription',
      context.packager.appInfo.productName,
    ]);
    console.log(`  • afterPack: icon.ico berhasil dipasang pada ${exeName}`);
  }

  // Pastikan NsisTarget mengekstrak __uninstaller.exe via UninstallerReader jika eksekusi langsung diblokir Windows
  const nsisTargetPath = path.join(rootDir, 'node_modules', 'app-builder-lib', 'out', 'targets', 'nsis', 'NsisTarget.js');
  if (fs.existsSync(nsisTargetPath)) {
    const content = fs.readFileSync(nsisTargetPath, 'utf8');
    const target = 'await wineVm.exec(installerPath, [], { env: { __COMPAT_LAYER: "RunAsInvoker" } });';
    if (content.includes(target)) {
      const replacement = [
        'await wineVm.exec(installerPath, [], { env: { ...process.env, __COMPAT_LAYER: "RunAsInvoker" } });',
        '            if (!(await (0, builder_util_1.exists)(uninstallerPath))) {',
        '                await nsisUtil_1.UninstallerReader.exec(installerPath, uninstallerPath);',
        '            }',
      ].join('\n');
      fs.writeFileSync(nsisTargetPath, content.replace(target, replacement), 'utf8');
    }
  }
};
