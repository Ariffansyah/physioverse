// Penerima data PhysioVerse Kit di web. Pasang dulu: npm install mqtt
//
// Contoh di komponen React (jalankan di browser, bukan di server):
//
//   useEffect(() => sambungKit({
//     url: "wss://broker.hivemq.com:8884/mqtt",   // samakan dengan broker di ESP32
//     idKit: "kit-a1b2c3",                        // tertulis di Serial Monitor
//     onGerbang1: (v1) => mulaiAnimasi(v1),
//     onHasil: (h) => { if (h.valid && !h.demo) simpan(h); },
//   }), []);
//
// Kalau broker memakai akun, buat akun khusus web yang hanya boleh membaca,
// karena sandi di kode web bisa dilihat siapa saja.

import mqtt from "mqtt";

export type HasilKit = {
  no: number;
  v1: number;        // m/s di gerbang 1
  v2: number;        // m/s di gerbang 2
  a: number;         // m/s^2
  selang: number;    // detik dari gerbang 1 ke 2
  jarak: number;     // meter antar gerbang
  selisih: number;   // persen, makin kecil makin konsisten
  valid: boolean;
  kalibrasi: boolean;
  demo: boolean;     // true = data contoh, jangan dipakai untuk riset
};

export type OpsiKit = {
  url: string;
  idKit: string;
  username?: string;
  password?: string;
  onHasil: (hasil: HasilKit) => void;
  onGerbang1?: (v1: number) => void;
  onStatus?: (tersambung: boolean) => void;
};

const KUNCI_ANGKA = ["no", "v1", "v2", "a", "selang", "jarak", "selisih"] as const;
const KUNCI_BOOLEAN = ["valid", "kalibrasi", "demo"] as const;

function bacaJson(teks: string): Record<string, unknown> | null {
  try {
    const isi: unknown = JSON.parse(teks);
    return typeof isi === "object" && isi !== null ? (isi as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function apakahHasil(isi: Record<string, unknown>): boolean {
  return (
    KUNCI_ANGKA.every((k) => Number.isFinite(isi[k])) &&
    KUNCI_BOOLEAN.every((k) => typeof isi[k] === "boolean")
  );
}

/** Menyambung ke kit. Mengembalikan fungsi untuk memutus sambungan. */
export function sambungKit(opsi: OpsiKit): () => void {
  const dasar = `physioverse/${opsi.idKit}`;
  const klien = mqtt.connect(opsi.url, {
    username: opsi.username,
    password: opsi.password,
    reconnectPeriod: 3000,
  });

  klien.on("connect", () => {
    klien.subscribe([`${dasar}/hasil`, `${dasar}/peristiwa`, `${dasar}/status`]);
  });
  klien.on("close", () => opsi.onStatus?.(false));
  klien.on("error", (e) => console.error("Kit sensor:", e.message));

  klien.on("message", (topik, muatan) => {
    const teks = muatan.toString();
    if (topik === `${dasar}/status`) {
      opsi.onStatus?.(teks === "online");
      return;
    }
    const isi = bacaJson(teks);
    if (!isi) return;
    if (topik === `${dasar}/hasil` && apakahHasil(isi)) {
      opsi.onHasil(isi as unknown as HasilKit);
    } else if (topik === `${dasar}/peristiwa` && isi.jenis === "gerbang1" && Number.isFinite(isi.v1)) {
      opsi.onGerbang1?.(isi.v1 as number);
    }
  });

  return () => {
    klien.end(true);
  };
}

/** Posisi mobil 3D dalam meter dari gerbang 1, untuk t detik setelah melewatinya. */
export function posisiMobil(hasil: HasilKit, t: number): number {
  const waktu = Math.min(Math.max(t, 0), hasil.selang);
  return hasil.v1 * waktu + 0.5 * hasil.a * waktu * waktu;
}
