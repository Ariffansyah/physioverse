"use client";

import { useState } from "react";
import { play } from "@/lib/sfx";

type Props = {
  tanya: string;
  contoh: string;
  kunci: number;
  /** Selisih terkecil yang tetap dianggap benar kalau 5% dari kuncinya terlalu sempit. */
  batasMin: number;
  benar: string;
  petunjuk: string;
  /** Muncul setelah dua kali salah. Hasil akhirnya tetap dihitung pemain. */
  langkah: string[];
  onBenar?: () => void;
};

/** Satu soal berjawaban angka. Beri `key` baru supaya soalnya mulai dari awal. */
export default function Soal({
  tanya, contoh, kunci, batasMin, benar, petunjuk, langkah, onBenar,
}: Props) {
  const [jawaban, setJawaban] = useState("");
  const [nilai, setNilai] = useState<"benar" | "salah" | "kosong" | null>(null);
  const [salah, setSalah] = useState(0);

  function periksa() {
    const angka = Number(jawaban.trim().replace("−", "-").replace(",", "."));
    if (jawaban.trim() === "" || !Number.isFinite(angka)) {
      setNilai("kosong");
      return;
    }
    if (Math.abs(angka - kunci) <= Math.max(Math.abs(kunci) * 0.05, batasMin)) {
      play("win");
      setNilai("benar");
      onBenar?.();
    } else {
      play("fail");
      setNilai("salah");
      setSalah((n) => n + 1);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        periksa();
      }}
      className="grid gap-4"
    >
      <label className="grid gap-2">
        <span className="text-[14px] leading-snug text-starlight">{tanya}</span>
        <input
          value={jawaban}
          onChange={(e) => {
            setJawaban(e.target.value);
            setNilai(null);
          }}
          placeholder={contoh}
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
        {nilai === "benar" && benar}
        {nilai === "salah" && petunjuk}
        {nilai === "kosong" && "Isi dengan angka dulu."}
      </p>

      {salah >= 2 && nilai !== "benar" && (
        <div className="grid gap-2 border-l border-rule pl-4">
          <p className="tag">Langkahnya</p>
          <ol className="grid gap-1.5 font-mono text-[13px] leading-relaxed text-ash">
            {langkah.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ol>
        </div>
      )}
    </form>
  );
}
