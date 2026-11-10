// Menyiapkan folder build/ untuk aplikasi desktop:
//   build/server/   = Next.js standalone (server.js, .next, node_modules, public) + seed.cjs
//   build/init.sql  = DDL lengkap dari prisma/schema.prisma
// Pemakaian: node scripts/prepare.mjs [--skip-build]

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DESKTOP = path.resolve(__dirname, '..');
const WEB = path.resolve(DESKTOP, '..', 'web');
const OUT = path.join(DESKTOP, 'build');
const SERVER = path.join(OUT, 'server');

const skipBuild = process.argv.includes('--skip-build');

function run(cmd, cwd) {
  console.log(`> ${cmd}  (${cwd})`);
  execSync(cmd, { cwd, stdio: 'inherit', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } });
}

function copy(src, dst) {
  if (!fs.existsSync(src)) return false;
  fs.cpSync(src, dst, { recursive: true, dereference: true, force: true });
  return true;
}

// 1. Build Next.js (output: "standalone")
if (!skipBuild) {
  run('npx prisma generate', WEB);
  run('npm run build', WEB);
}

const standalone = path.join(WEB, '.next', 'standalone');
if (!fs.existsSync(path.join(standalone, 'server.js'))) {
  throw new Error(`Tidak menemukan ${standalone}\\server.js. Pastikan next.config.ts memakai output: "standalone".`);
}

// 2. Salin standalone + aset statis
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
copy(standalone, SERVER);
copy(path.join(WEB, '.next', 'static'), path.join(SERVER, '.next', 'static'));
copy(path.join(WEB, 'public'), path.join(SERVER, 'public'));
// .env tidak dibawa: DATABASE_URL & JWT_SECRET disuntikkan oleh Electron saat runtime.
for (const f of ['.env', '.env.local', '.env.production']) fs.rmSync(path.join(SERVER, f), { force: true });

// 3. Pastikan Prisma Client + query engine & dependensi seed ikut
for (const mod of ['.prisma', '@prisma/client', 'bcryptjs']) {
  copy(path.join(WEB, 'node_modules', mod), path.join(SERVER, 'node_modules', mod));
}

// 4. DDL awal dari schema.prisma
run(
  `npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script --output "${path.join(OUT, 'init.sql')}"`,
  WEB,
);

// 5. Bundle seed.ts -> seed.cjs (dijalankan sekali saat database baru dibuat)
await build({
  entryPoints: [path.join(WEB, 'prisma', 'seed.ts')],
  outfile: path.join(SERVER, 'seed.cjs'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  external: ['@prisma/client', '.prisma/*', 'bcryptjs'],
});

console.log('\nSelesai. Isi build/ siap dipaketkan.');

