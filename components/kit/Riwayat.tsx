"use client";

import { useState } from "react";
import { DAFTAR_MODE, MODE, type Dorongan } from "./mode";

const KOLOM = [
  "no", "v1", "v2", "a", "selang", "jarak", "selisih", "valid", "kalibrasi", "mode",
] as const;

const kunci = (idKit: string) => `riwayatKit:${idKit}`;

export function bacaRiwayat(idKit: string): Dorongan[] {
  try {
    const isi: unknown = JSON.parse(localStorage.getItem(kunci(idKit)) ?? "[]");
    return Array.isArray(isi) ? isi : [];
  } catch {
    return [];
  }
}

export function simpanRiwayat(idKit: string, riwayat: Dorongan[]) {
  try {
    localStorage.setItem(kunci(idKit), JSON.stringify(riwayat));
  } catch {
    // penyimpanan diblokir atau penuh, riwayatnya tetap ada sampai halaman ditutup
  }
}

function unduhCsv(riwayat: Dorongan[]) {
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
  riwayat: Dorongan[];
  onHapus: () => void;
}) {
  const [yakin, setYakin] = useState(false);
  const valid = riwayat.filter((h) => h.valid);
  const tanpaMode = valid.filter((h) => !h.mode).length;

  return (
    <div className="grid gap-3 border-t border-rule pt-5">
      <p className="text-[13px] text-ash">
        {riwayat.length} data terekam, {valid.length} valid.
      </p>
      <dl className="grid gap-1 text-[13px] text-ash">
        {DAFTAR_MODE.map((m) => (
          <Jumlah key={m} nama={MODE[m].label} nilai={valid.filter((h) => h.mode === m).length} />
        ))}
        {tanpaMode > 0 && <Jumlah nama="Tanpa mode (data lama)" nilai={tanpaMode} />}
      </dl>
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

function Jumlah({ nama, nilai }: { nama: string; nilai: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{nama}</dt>
      <dd className="font-mono tabular-nums text-starlight">{nilai} valid</dd>
    </div>
  );
}
