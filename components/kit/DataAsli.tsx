"use client";

import { useEffect, useRef, useState } from "react";
import { play } from "@/lib/sfx";
import GrafikKecepatan from "./GrafikKecepatan";
import { posisiMobil, sambungKit, type HasilKit } from "./kitSensor";
import { DAFTAR_MODE, MODE, type Dorongan, type Mode } from "./mode";
import Riwayat, { bacaRiwayat, simpanRiwayat } from "./Riwayat";
import Soal from "./Soal";
import TitikBerhenti from "./TitikBerhenti";

// Harus broker yang sama dengan di physioverse_kit.ino.
// Broker publik ini hanya untuk uji coba. Ganti sebelum lomba.
const BROKER = "wss://broker.emqx.io:8084/mqtt";

// Sama dengan data contoh dari perintah "d" di ESP32.
const CONTOH: HasilKit = {
  no: 0, v1: 0.74, v2: 0.65, a: -0.3475, selang: 0.259,
  jarak: 0.18, selisih: 0, valid: true, kalibrasi: true, demo: true,
};

const rapikan = (id: string) => id.trim().toLowerCase();
const idSah = (id: string) => /^kit-[0-9a-f]{6}$/.test(id);

function idTersimpan() {
  try {
    return localStorage.getItem("idKit") ?? "";
  } catch {
    return "";
  }
}

function modeTersimpan(): Mode {
  try {
    const m = localStorage.getItem("modeKit");
    return DAFTAR_MODE.find((k) => k === m) ?? "datar";
  } catch {
    return "datar";
  }
}

type Props = {
  /** Dipanggil tiap ada dorongan yang datanya valid, termasuk data contoh. */
  onData: (hasil: HasilKit) => void;
  url?: string;
  /** Akun broker khusus web yang hanya boleh membaca. Nilainya terlihat siapa saja. */
  username?: string;
  password?: string;
  /** Dari tautan di kit. Kalau bentuknya benar, langsung disambungkan. */
  idAwal?: string;
};

/** Muat dengan `ssr: false`: ID kit dan mode dibaca dari localStorage saat render pertama. */
export default function DataAsli({
  onData, url = BROKER, username, password, idAwal = "",
}: Props) {
  const [ketikan, setKetikan] = useState(() => idAwal || idTersimpan());
  const [idKit, setIdKit] = useState(() => (idSah(rapikan(idAwal)) ? rapikan(idAwal) : null));
  const [tersambung, setTersambung] = useState(false);
  const [hasil, setHasil] = useState<Dorongan | null>(null);
  const [riwayat, setRiwayat] = useState(() => (idKit ? bacaRiwayat(idKit) : []));
  // Bertambah tiap dorongan, supaya soalnya mulai dari awal walau angkanya sama.
  const [ke, setKe] = useState(0);
  const [terjawab, setTerjawab] = useState(false);
  const [mode, setMode] = useState(modeTersimpan);

  // Supaya sambungan tidak diulang tiap kali halaman induk dirender.
  const kirim = useRef(onData);
  useEffect(() => {
    kirim.current = onData;
  }, [onData]);

  // `terima` dipegang sambungan sejak awal, jadi mode terbaru harus lewat ref.
  const modeKini = useRef(mode);
  useEffect(() => {
    modeKini.current = mode;
  }, [mode]);

  function terima(h: HasilKit) {
    // Siapa pun bisa mengirim ke broker publik, jadi gerakan yang mustahil diabaikan.
    if (h.selang <= 0 || posisiMobil(h, h.selang) <= 0) return;
    // Angka contohnya melambat, seperti di meja datar.
    const dorongan: Dorongan = { ...h, mode: h.demo ? "datar" : modeKini.current };
    setHasil(dorongan);
    setKe((n) => n + 1);
    setTerjawab(false);
    if (!h.demo) setRiwayat((lama) => [...lama, dorongan]);
    if (h.valid) kirim.current(h);
  }

  useEffect(() => {
    if (!idKit) return;
    const putus = sambungKit({
      url, idKit, username, password, onHasil: terima, onStatus: setTersambung,
    });
    return () => {
      putus();
      setTersambung(false);
    };
  }, [idKit, url, username, password]);

  useEffect(() => {
    if (idKit) simpanRiwayat(idKit, riwayat);
  }, [idKit, riwayat]);

  const idRapi = rapikan(ketikan);
  const idBenar = idSah(idRapi);

  function sambungkan() {
    if (!idBenar) return;
    play("select");
    try {
      localStorage.setItem("idKit", idRapi);
    } catch {
      // penyimpanan diblokir, ID tinggal diketik lagi lain kali
    }
    setIdKit(idRapi);
    setRiwayat(bacaRiwayat(idRapi));
  }

  function pilihMode(m: Mode) {
    if (m === mode) return;
    play("move");
    setMode(m);
    try {
      localStorage.setItem("modeKit", m);
    } catch {
      // penyimpanan diblokir, mode kembali ke meja datar setelah halaman dimuat ulang
    }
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
                ? `Tersambung ke ${idKit}. ${mode === "miring" ? "Lepas" : "Dorong"} mobilnya!`
                : `Menunggu ${idKit}. Pastikan kit menyala dan WiFi-nya tersambung.`}
        </p>
      </form>

      <div className="grid gap-2">
        <p id="label-mode" className="tag">Mode uji</p>
        <div role="group" aria-labelledby="label-mode" className="hud grid grid-cols-3 gap-1 p-1">
          {DAFTAR_MODE.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => pilihMode(m)}
              className={`rounded-md px-1 py-2.5 text-[13px] transition-colors duration-500 ease-settle ${
                mode === m ? "bg-graphite-hi text-quantum" : "text-ash hover:text-starlight"
              }`}
            >
              {MODE[m].label}
            </button>
          ))}
        </div>
        <p className="text-[13px] leading-relaxed text-ash">
          {MODE[mode].cara} Mode ini dicatat di data berikutnya.
        </p>
      </div>

      {hasil && !hasil.valid && (
        <p role="alert" className="border-l border-oxide pl-4 text-[14px] leading-relaxed text-oxide">
          Datanya belum konsisten (selisih {hasil.selisih.toFixed(1)}%). Ulangi percobaannya.
        </p>
      )}

      {hasil?.valid && (
        <div key={ke} className="grid gap-4 border-t border-rule pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`chip ${hasil.demo ? "[--tint:var(--color-champagne)]" : "[--tint:var(--color-quantum)]"}`}
            >
              {hasil.demo ? "Data contoh" : `Data ke-${hasil.no}`}
            </span>
            {hasil.mode && <span className="chip">{MODE[hasil.mode].label}</span>}
            {!hasil.demo && !hasil.kalibrasi && (
              <span className="text-[12px] text-oxide">Kit belum dikalibrasi</span>
            )}
          </div>

          <dl className="grid grid-cols-3 gap-3">
            <Bacaan nama="v₁" nilai={hasil.v1} satuan="m/s" />
            <Bacaan nama="v₂" nilai={hasil.v2} satuan="m/s" />
            <Bacaan nama="t" nilai={hasil.selang} satuan="s" />
          </dl>

          <Soal
            tanya="Berapa percepatannya (m/s²)?"
            contoh="boleh minus, misalnya -1.2"
            kunci={hasil.a}
            batasMin={0.02}
            benar={`Benar! a = (v₂ − v₁) / t = ${hasil.a.toFixed(3)} m/s².`}
            petunjuk={`Belum tepat. Pakai a = (v₂ − v₁) / t${
              hasil.a < 0 ? ", dan perhatikan tanda minusnya" : ""
            }.`}
            langkah={[
              `v₂ − v₁ = ${hasil.v2.toFixed(3)} − ${hasil.v1.toFixed(3)} = ${(hasil.v2 - hasil.v1).toFixed(3)} m/s`,
              `a = (v₂ − v₁) / t = ${(hasil.v2 - hasil.v1).toFixed(3)} / ${hasil.selang.toFixed(3)} = ?`,
            ]}
            onBenar={() => setTerjawab(true)}
          />

          {terjawab && (
            <>
              <GrafikKecepatan hasil={hasil} />
              {/* Di papan miring mobilnya makin cepat, jadi tidak ada titik berhentinya. */}
              {hasil.mode !== "miring" && <TitikBerhenti hasil={hasil} />}
            </>
          )}
        </div>
      )}

      {riwayat.length > 0 && <Riwayat riwayat={riwayat} onHapus={() => setRiwayat([])} />}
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
