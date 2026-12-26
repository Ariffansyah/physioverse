import { stoppingDistance } from "@/lib/physics";
import type { HasilKit } from "./kitSensor";
import Soal from "./Soal";

// Lebih pelan dari ini, a yang tampil tiga desimal terlalu kasar untuk dipakai menghitung.
const PERLAMBATAN_MIN = 0.05;

/** Misi dari angka pemain sendiri: tebak di mana mobilnya berhenti, lalu ukur di meja. */
export default function TitikBerhenti({ hasil }: { hasil: HasilKit }) {
  const perlambatan = -hasil.a;
  const s = stoppingDistance(hasil.v2, perlambatan);

  return (
    <div className="grid gap-4 border-t border-rule pt-5">
      <p className="tag">Misi lanjutan</p>
      {perlambatan < PERLAMBATAN_MIN ? (
        <p className="text-[14px] leading-relaxed text-ash">
          Di dorongan ini mobilnya tidak cukup melambat, jadi titik berhentinya tidak bisa dihitung.
          Coba dorong lagi di permukaan yang datar.
        </p>
      ) : (
        <Soal
          tanya="Kalau terus melambat seperti itu, berapa meter dari gerbang 2 mobilnya berhenti?"
          contoh="dalam meter, misalnya 1.5"
          kunci={s}
          batasMin={0.01}
          benar={`Benar! s = ${s.toFixed(3)} m, sekitar ${Math.round(s * 100)} cm dari gerbang 2.${
            hasil.demo ? "" : " Sekarang ukur jarak berhentinya pakai penggaris, lalu bandingkan."
          }`}
          petunjuk="Belum tepat. Saat berhenti kecepatannya nol, jadi pakai s = v₂² / (2|a|)."
          langkah={[
            "0 = v₂² − 2 · |a| · s",
            "s = v₂² / (2 · |a|)",
            `s = ${hasil.v2.toFixed(3)}² / (2 × ${perlambatan.toFixed(3)}) = ?`,
          ]}
        />
      )}
    </div>
  );
}
