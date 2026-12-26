"use client";

import { useEffect, useRef, useState } from "react";
import { play } from "@/lib/sfx";
import { posisiMobil, sambungKit, type HasilKit } from "./kitSensor";

// Harus broker yang sama dengan di physioverse_kit.ino.
// Broker publik ini hanya untuk uji coba. Ganti sebelum lomba.
const BROKER = "wss://broker.hivemq.com:8884/mqtt";

// Sama dengan data contoh dari perintah "d" di ESP32.
const CONTOH: HasilKit = {
  no: 0, v1: 0.74, v2: 0.65, a: -0.3475, selang: 0.259,
  jarak: 0.18, selisih: 0, valid: true, kalibrasi: true, demo: true,
};

const KOLOM_CSV = [
  "no", "v1", "v2", "a", "selang", "jarak", "selisih", "valid", "kalibrasi",
] as const;

function idTersimpan() {
  try {
    return localStorage.getItem("idKit") ?? "";
  } catch {
    return "";
  }
}

type Props = {
  /** Dipanggil tiap ada dorongan yang datanya valid, termasuk data contoh. */
  onData: (hasil: HasilKit) => void;
  url?: string;
};

/** Muat dengan `ssr: false`: ID kit dibaca dari localStorage saat render pertama. */
export default function DataAsli({ onData, url = BROKER }: Props) {
  const [ketikan, setKetikan] = useState(idTersimpan);
  const [idKit, setIdKit] = useState<string | null>(null);
  const [tersambung, setTersambung] = useState(false);
  const [hasil, setHasil] = useState<HasilKit | null>(null);
  const [riwayat, setRiwayat] = useState<HasilKit[]>([]);
  const [jawaban, setJawaban] = useState("");
  const [nilai, setNilai] = useState<"benar" | "salah" | "kosong" | null>(null);

  // Supaya sambungan tidak diulang tiap kali halaman induk dirender.
  const kirim = useRef(onData);
  useEffect(() => {
    kirim.current = onData;
  }, [onData]);

  function terima(h: HasilKit) {
    // Siapa pun bisa mengirim ke broker publik, jadi gerakan yang mustahil diabaikan.
    if (h.selang <= 0 || posisiMobil(h, h.selang) <= 0) return;
    setHasil(h);
    setJawaban("");
    setNilai(null);
    if (!h.demo) setRiwayat((lama) => [...lama, h]);
    if (h.valid) kirim.current(h);
  }

  useEffect(() => {
    if (!idKit) return;
    const putus = sambungKit({ url, idKit, onHasil: terima, onStatus: setTersambung });
    return () => {
      putus();
      setTersambung(false);
    };
  }, [idKit, url]);

  const idRapi = ketikan.trim().toLowerCase();
  const idBenar = /^kit-[0-9a-f]{6}$/.test(idRapi);

  function sambungkan() {
    if (!idBenar) return;
    play("select");
    try {
      localStorage.setItem("idKit", idRapi);
    } catch {
      // penyimpanan diblokir, ID tinggal diketik lagi lain kali
    }
    setIdKit(idRapi);
  }

  function periksa() {
    if (!hasil) return;
    const angka = Number(jawaban.trim().replace("−", "-").replace(",", "."));
    if (jawaban.trim() === "" || !Number.isFinite(angka)) {
      setNilai("kosong");
      return;
    }
    const batas = Math.max(Math.abs(hasil.a) * 0.05, 0.02);
    const benar = Math.abs(angka - hasil.a) <= batas;
    play(benar ? "win" : "fail");
    setNilai(benar ? "benar" : "salah");
  }

  function unduhCsv() {
    const baris = riwayat.map((h) => KOLOM_CSV.map((k) => h[k]).join(","));
    const isi = [KOLOM_CSV.join(","), ...baris].join("\n");
    const alamat = URL.createObjectURL(new Blob([isi], { type: "text/csv" }));
    const tautan = document.createElement("a");
    tautan.href = alamat;
    tautan.download = "data-laju.csv";
    tautan.click();
    setTimeout(() => URL.revokeObjectURL(alamat), 1000);
  }

  return (
    <section
      aria-label="Data asli dari kit LAJU"
      className="grid gap-5 border-b border-rule p-6"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sambungkan();
        }}
        className="grid gap-3"
      >
        <label className="grid gap-2">
          <span className="tag">ID kit</span>
          <input
            value={ketikan}
            onChange={(e) => setKetikan(e.target.value)}
            placeholder="kit-a1b2c3"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            className="field w-full px-3.5 py-3 font-mono text-[16px] text-starlight placeholder:text-ashdim"
          />
        </label>
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={!idBenar || idRapi === idKit} className="btn grow">
            Sambungkan
          </button>
          <button type="button" onClick={() => terima(CONTOH)} className="btn grow">
            Pakai data contoh
          </button>
        </div>
        <p role="status" className="text-[13px] leading-relaxed text-ash">
          {idRapi !== "" && !idBenar
            ? "ID kit diawali kit- lalu 6 karakter, isinya angka 0-9 atau huruf a-f."
            : !idKit
              ? "Ketik ID kit yang muncul di Serial Monitor. Belum punya alatnya? Pakai data contoh."
              : tersambung
                ? `Tersambung ke ${idKit}. Dorong mobilnya!`
                : `Menunggu ${idKit}. Pastikan kit menyala dan WiFi-nya tersambung.`}
        </p>
      </form>

      {hasil && !hasil.valid && (
        <p role="alert" className="border-l border-oxide pl-4 text-[14px] leading-relaxed text-oxide">
          Datanya belum konsisten (selisih {hasil.selisih.toFixed(1)}%). Ulangi dorongannya.
        </p>
      )}

      {hasil?.valid && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            periksa();
          }}
          className="grid gap-4 border-t border-rule pt-5"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`chip ${hasil.demo ? "[--tint:var(--color-champagne)]" : "[--tint:var(--color-quantum)]"}`}
            >
              {hasil.demo ? "Data contoh" : `Dorongan ke-${hasil.no}`}
            </span>
            {!hasil.demo && !hasil.kalibrasi && (
              <span className="text-[12px] text-oxide">Kit belum dikalibrasi</span>
            )}
          </div>

          <dl className="grid grid-cols-3 gap-3">
            <Bacaan nama="v₁" nilai={hasil.v1} satuan="m/s" />
            <Bacaan nama="v₂" nilai={hasil.v2} satuan="m/s" />
            <Bacaan nama="t" nilai={hasil.selang} satuan="s" />
          </dl>

          <label className="grid gap-2">
            <span className="text-[14px] leading-snug text-starlight">
              Berapa percepatannya (m/s²)?
            </span>
            <input
              value={jawaban}
              onChange={(e) => {
                setJawaban(e.target.value);
                setNilai(null);
              }}
              placeholder="boleh minus, misalnya -1.2"
              autoComplete="off"
              className="field w-full px-3.5 py-3 font-mono text-[16px] tabular-nums text-starlight placeholder:text-ashdim"
            />
          </label>
          <button type="submit" className="btn btn-hot w-full">
            Periksa
          </button>
          <p
            role="status"
            className={`text-[14px] leading-relaxed ${nilai === "benar" ? "text-champagne" : "text-oxide"}`}
          >
            {nilai === "benar" && `Benar! a = (v₂ − v₁) / t = ${hasil.a.toFixed(3)} m/s².`}
            {nilai === "salah" &&
              "Belum tepat. Pakai a = (v₂ − v₁) / t, dan perhatikan tanda minusnya."}
            {nilai === "kosong" && "Isi dengan angka dulu."}
          </p>
        </form>
      )}

      {riwayat.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-5">
          <p className="text-[13px] text-ash">
            {riwayat.length} dorongan terekam, {riwayat.filter((h) => h.valid).length} valid.
          </p>
          <button type="button" onClick={unduhCsv} className="btn">
            Unduh CSV
          </button>
        </div>
      )}
    </section>
  );
}

function Bacaan({ nama, nilai, satuan }: { nama: string; nilai: number; satuan: string }) {
  return (
    <div className="grid gap-1">
      <dt className="font-mono text-[12px] text-ash">{nama}</dt>
      <dd className="font-mono text-[16px] tabular-nums text-champagne">
        {nilai.toFixed(3)} <span className="text-[12px] text-ash">{satuan}</span>
      </dd>
    </div>
  );
}
