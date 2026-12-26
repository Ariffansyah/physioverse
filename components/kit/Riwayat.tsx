"use client";

import { useState } from "react";
import type { HasilKit } from "./kitSensor";

const KOLOM = [
  "no", "v1", "v2", "a", "selang", "jarak", "selisih", "valid", "kalibrasi",
] as const;

const kunci = (idKit: string) => `riwayatKit:${idKit}`;

export function bacaRiwayat(idKit: string): HasilKit[] {
  try {
    const isi: unknown = JSON.parse(localStorage.getItem(kunci(idKit)) ?? "[]");
    return Array.isArray(isi) ? isi : [];
  } catch {
    return [];
  }
}

export function simpanRiwayat(idKit: string, riwayat: HasilKit[]) {
  try {
    localStorage.setItem(kunci(idKit), JSON.stringify(riwayat));
  } catch {
    // penyimpanan diblokir atau penuh, riwayatnya tetap ada sampai halaman ditutup
  }
}

function unduhCsv(riwayat: HasilKit[]) {
  const baris = riwayat.map((h) => KOLOM.map((k) => h[k]).join(","));
  const isi = [KOLOM.join(","), ...baris].join("\n");
  const alamat = URL.createObjectURL(new Blob([isi], { type: "text/csv" }));
  const tautan = document.createElement("a");
  tautan.href = alamat;
  tautan.download = "data-laju.csv";
  tautan.click();
  setTimeout(() => URL.revokeObjectURL(alamat), 1000);
}

export default function Riwayat({
  riwayat,
  onHapus,
}: {
  riwayat: HasilKit[];
  onHapus: () => void;
}) {
  const [yakin, setYakin] = useState(false);

  return (
    <div className="grid gap-3 border-t border-rule pt-5">
      <p className="text-[13px] text-ash">
        {riwayat.length} dorongan terekam, {riwayat.filter((h) => h.valid).length} valid.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => unduhCsv(riwayat)} className="btn grow">
          Unduh CSV
        </button>
        <button
          type="button"
          onClick={() => (yakin ? onHapus() : setYakin(true))}
          onBlur={() => setYakin(false)}
          className="btn grow [--tint:var(--color-oxide)]"
        >
          {yakin ? "Yakin hapus?" : "Hapus"}
        </button>
      </div>
    </div>
  );
}
