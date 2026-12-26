import { CHAMBERS } from "@/lib/levels";
import type { HasilKit } from "./kitSensor";

const WARNA = CHAMBERS.kinetics.tint;
const KIRI = 34;
const KANAN = 262;
const ATAS = 30;
const DASAR = 140;

/** Kecepatan terhadap waktu dari dua gerbang. Tampilkan setelah pemain menemukan percepatannya. */
export default function GrafikKecepatan({ hasil }: { hasil: HasilKit }) {
  const { v1, v2, a, selang } = hasil;
  const y = (v: number) => DASAR - (v / Math.max(v1, v2)) * (DASAR - ATAS);
  const naik = v2 > v1;

  return (
    <figure className="grid gap-2">
      <figcaption className="text-[14px] leading-snug text-starlight">
        Percepatan itu kemiringan garis ini
      </figcaption>
      <svg
        viewBox="0 0 320 168"
        role="img"
        aria-label={`Grafik kecepatan terhadap waktu. Kecepatannya ${naik ? "naik" : "turun"} dari ${v1.toFixed(3)} menjadi ${v2.toFixed(3)} m/s dalam ${selang.toFixed(3)} detik, jadi kemiringannya ${a.toFixed(3)} m/s².`}
        className="w-full font-mono text-[11px] tabular-nums"
      >
        <path d={`M${KIRI} ${ATAS - 12}V${DASAR}H${KANAN + 20}`} fill="none" className="stroke-rule" />
        <path d={`M${KIRI} ${y(v1)}H${KANAN}V${y(v2)}`} fill="none" strokeDasharray="4 4" className="stroke-ashdim" />
        <path d={`M${KIRI} ${y(v1)}L${KANAN} ${y(v2)}`} strokeWidth="2" strokeLinecap="round" stroke={WARNA} />
        {[[KIRI, v1], [KANAN, v2]].map(([x, v]) => (
          <circle key={x} cx={x} cy={y(v)} r="5" strokeWidth="2" fill={WARNA} className="stroke-obsidian" />
        ))}

        <g className="fill-starlight">
          <text x={KIRI + 6} y={y(v1) + (naik ? 20 : -12)}>v₁ {v1.toFixed(3)} m/s</text>
          <text x={KANAN + 10} y={y(v2) + (naik ? -8 : 18)} textAnchor="middle">v₂ {v2.toFixed(3)} m/s</text>
        </g>
        <g className="fill-ash">
          <text x={KIRI - 8} y={DASAR + 4} textAnchor="end">0</text>
          <text x={KIRI} y={DASAR + 18} textAnchor="middle">0 s</text>
          <text x={KANAN} y={DASAR + 18} textAnchor="middle">{selang.toFixed(3)} s</text>
        </g>
      </svg>
      <p className="text-[12px] leading-relaxed text-ash">
        Yang diukur cuma dua titiknya. Garis lurus di antaranya berlaku kalau percepatannya tetap.
      </p>
    </figure>
  );
}
