import type { HasilKit } from "./kitSensor";

/** Kondisi uji. Kuncinya ikut tertulis di CSV, jadi jangan diganti setelah ada data. */
export const MODE = {
  datar: {
    label: "Meja datar",
    cara: "Dorong mobilnya, lalu lepas sebelum gerbang 1.",
  },
  kain: {
    label: "Kain",
    cara: "Bentangkan kain di jalur mobil di meja datar. Dorong, lalu lepas sebelum gerbang 1.",
  },
  miring: {
    label: "Papan miring",
    cara: "Tinggikan ujung gerbang 1. Lepas mobilnya dari atas, jangan didorong.",
  },
} as const;

export type Mode = keyof typeof MODE;

export const DAFTAR_MODE = Object.keys(MODE) as Mode[];

/** Mode dipilih di web, bukan dikirim kit. Data yang terekam sebelum ada pilihan ini tidak punya mode. */
export type Dorongan = HasilKit & { mode?: Mode };
