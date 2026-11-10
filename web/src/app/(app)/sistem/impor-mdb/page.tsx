import fs from 'node:fs';
import { ImporMdbClient } from './ImporMdbClient';

export default async function ImporMdbPage() {
  const candidatePaths = [
    'G:\\krishand\\invc\\601\\invcdat2020.MDB',
  ];

  const detectedFiles: { path: string; sizeMb: string }[] = [];
  for (const p of candidatePaths) {
    try {
      if (fs.existsSync(p)) {
        const st = fs.statSync(p);
        detectedFiles.push({
          path: p,
          sizeMb: (st.size / (1024 * 1024)).toFixed(2),
        });
      }
    } catch {
      // abaikan
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Impor & Konversi Database Access (.MDB)</h1>
          <p className="page-desc">
            Buka file database Microsoft Access (.mdb / .accdb) dan konversikan seluruh data master & transaksi ke database PostgreSQL lokal
          </p>
        </div>
      </div>

      <ImporMdbClient detectedFiles={detectedFiles} />
    </div>
  );
}

