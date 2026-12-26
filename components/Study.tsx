"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Loading from "@/components/Loading";
import MenuLink from "@/components/MenuLink";
import { CHAMBERS, LEVELS, getLevel, type ChamberKey } from "@/lib/levels";
import { LESSONS } from "@/lib/lesson";
import { play } from "@/lib/sfx";
import type { HasilKit } from "./kit/kitSensor";

const World = dynamic(() => import("./game/World"), { ssr: false });
const DataAsli = dynamic(() => import("./kit/DataAsli"), { ssr: false });

// A real push takes a fraction of a second, too quick to follow by eye.
const REPLAY_SECONDS = 2.5;

const MODES = [
  { key: "sim", label: "Simulasi" },
  { key: "kit", label: "Data asli" },
] as const;

// A link on the kit itself, /belajar/kinetics?kit=kit-a1b2c3, opens the measured mode.
// Read in the browser so the page can stay prerendered.
const never = () => () => {};
const kitInUrl = () => new URLSearchParams(location.search).get("kit");
const kitOnServer = () => null;

export default function Study({ chamber }: { chamber: ChamberKey }) {
  const lesson = LESSONS[chamber];
  const level = getLevel(lesson.levelId)!;
  const room = CHAMBERS[chamber];
  const firstMission = LEVELS.find((l) => l.chamber === chamber)!;

  const defaults = { ...level.defaults, ...lesson.defaults };
  const [params, setParams] = useState<Record<string, number>>(defaults);
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState(false);
  const goLive = useCallback(() => setLive(true), []);
  const [runToken, setRunToken] = useState(0);
  // Only phones can fold the sliders. They start folded there, so the scene is in view.
  const [knobs, setKnobs] = useState(false);
  const [reading, setReading] = useState<number | null>(null);
  const linkedKit = useSyncExternalStore(never, kitInUrl, kitOnServer);
  const [picked, setPicked] = useState<"sim" | "kit" | null>(null);
  const mode = picked ?? (chamber === "kinetics" && linkedKit !== null ? "kit" : "sim");
  const [kitOpened, setKitOpened] = useState(false);
  const [push, setPush] = useState<HasilKit | null>(null);

  useEffect(() => {
    if (!live) return;
    const id = setTimeout(() => {
      setReading(null);
      setRunToken((t) => t + 1);
    }, 420);
    return () => clearTimeout(id);
  }, [params, live]);

  function replay() {
    play("run");
    setReading(null);
    setRunToken((t) => t + 1);
  }

  function switchMode(next: "sim" | "kit") {
    if (next === mode) return;
    play("move");
    setPicked(next);
    setKitOpened(true);
    setReading(null);
    if (next === "kit") {
      setRunToken((t) => t + 1);
    } else {
      setParams(defaults);
    }
  }

  const steps = lesson.steps(params, level);
  const kit = mode === "kit";
  const slowdown = push ? Math.max(1, REPLAY_SECONDS / push.selang) : 1;
  const measured: Record<string, number> = push
    ? { v0: push.v1, accel: push.a, distance: push.jarak, duration: push.selang, slowdown }
    : { v0: 0, accel: 0 };

  return (
    <div className="relative z-2 flex min-h-svh flex-col lg:h-svh lg:grid lg:grid-cols-[minmax(0,1fr)_27rem] lg:overflow-hidden">
      <section
        aria-label="Simulasi"
        className="relative h-[64vh] min-h-0 overflow-hidden sm:overflow-visible lg:h-auto"
      >
        <World
          levelId={level.id}
          params={kit ? measured : params}
          runToken={kit && !push ? 0 : runToken}
          onFinish={setReading}
          onReady={() => setReady(true)}
          orbit={{ camera: lesson.camera, target: lesson.target, spin: true }}
        />

        <div className="pointer-events-none absolute inset-0 z-[70]">
          <Loading label="Menyiapkan simulasi" done={ready} onGone={goLive} />
        </div>

        <div className="absolute left-4 top-4 flex items-center gap-4">
          <span className="hud px-3 py-2">
            <MenuLink label="Menu" />
          </span>
          <Link
            href="/belajar"
            onClick={() => play("back")}
            className="hud px-3 py-2 font-mono text-[11px] tracking-[0.18em] uppercase text-ash transition-colors duration-500 ease-settle hover:text-champagne"
          >
            Ruang lain
          </Link>
        </div>

        {/* On a phone the mode switch sits up top, so the panel covers no more of the scene. */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 top-16 z-30 flex flex-col justify-end gap-3 sm:inset-x-auto sm:left-4 sm:w-[20rem]">
          {chamber === "kinetics" && (
            <div
              role="group"
              aria-label="Sumber angka"
              className="hud pointer-events-auto mb-auto grid grid-cols-2 gap-1 p-1 sm:mb-0"
            >
              {MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  aria-pressed={mode === m.key}
                  onClick={() => switchMode(m.key)}
                  className={`rounded-md py-2.5 text-[13px] transition-colors duration-500 ease-settle ${
                    mode === m.key ? "bg-graphite-hi" : "text-ash hover:text-starlight"
                  }`}
                  style={mode === m.key ? { color: room.tint } : undefined}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}

          <div className="hud pointer-events-auto grid gap-3 bg-graphite/90 p-4 backdrop-blur-sm">
            {kit ? (
              <>
                <p role="status" className="text-[13px] leading-relaxed text-ash">
                  {push ? (
                    <>
                      {push.demo ? "Data contoh" : `Dorongan ke-${push.no}`},{" "}
                      <span className="font-mono tabular-nums" style={{ color: room.tint }}>
                        {slowdown > 1 ? `diperlambat ${slowdown.toFixed(1)}×` : "kecepatan asli"}
                      </span>
                    </>
                  ) : (
                    "Kereta menunggu dorongan pertamamu."
                  )}
                </p>
                <button
                  type="button"
                  onClick={replay}
                  disabled={!push}
                  className="btn w-full"
                  style={{ ["--tint" as string]: room.tint }}
                >
                  Putar ulang
                </button>
              </>
            ) : (
              <>
                <p className="tag hidden sm:block">Atur sendiri</p>
                <button
                  type="button"
                  onClick={() => {
                    play("move");
                    setKnobs((open) => !open);
                  }}
                  aria-expanded={knobs}
                  className="flex items-center justify-between gap-3 sm:hidden"
                >
                  <span className="tag">Atur sendiri</span>
                  <span className="font-mono text-[11px] tracking-[0.16em] text-champagne">
                    {knobs ? "TUTUP ▾" : "BUKA ▴"}
                  </span>
                </button>

                <div className={knobs ? "grid gap-3" : "hidden sm:grid sm:gap-3"}>
                  {lesson.controls.map((c) => (
                    <label key={c.key} className="grid gap-1.5">
                      <span className="flex items-baseline justify-between gap-3 text-[13px] text-ash">
                        {c.label}
                        <span className="font-mono tabular-nums" style={{ color: room.tint }}>
                          {params[c.key].toFixed(c.step < 0.1 ? 3 : c.step < 1 ? 2 : 0)} {c.unit}
                        </span>
                      </span>
                      <input
                        type="range"
                        min={c.min}
                        max={c.max}
                        step={c.step}
                        value={params[c.key]}
                        onChange={(e) =>
                          setParams((p) => ({ ...p, [c.key]: Number(e.target.value) }))
                        }
                        className="w-full"
                        style={{ accentColor: room.tint }}
                      />
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={replay}
                    className="btn mt-1 w-full"
                    style={{ ["--tint" as string]: room.tint }}
                  >
                    Putar ulang
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <main className="flex min-h-0 flex-col border-rule bg-obsidian/85 backdrop-blur-sm lg:border-l lg:overflow-y-auto">
        {/* Hidden rather than unmounted, so switching modes never drops the recorded pushes. */}
        {(kit || kitOpened) && (
          <div hidden={!kit}>
            <DataAsli
              url={process.env.NEXT_PUBLIC_MQTT_URL || undefined}
              username={process.env.NEXT_PUBLIC_MQTT_USERNAME || undefined}
              password={process.env.NEXT_PUBLIC_MQTT_PASSWORD || undefined}
              idAwal={linkedKit ?? undefined}
              onData={(h) => {
                setPush(h);
                if (kit) replay();
              }}
            />
          </div>
        )}

        <div className="grid gap-4 border-b border-rule p-6">
          <p className="tag" style={{ color: room.tint }}>
            {room.name}
          </p>
          <h1 className="text-[clamp(1.6rem,1.2rem+1.4vw,2.2rem)] leading-tight">{lesson.title}</h1>
          <p className="text-[15px] leading-relaxed text-ash">
            {kit
              ? "Dorong mobil mainan melewati dua gerbang sensor. Kereta di layar memutar ulang gerakannya, lalu kamu yang menghitung percepatannya."
              : lesson.intro}
          </p>
        </div>

        <div className="grid gap-3 border-b border-rule p-6">
          <p className="tag">Apa yang terjadi</p>
          {lesson.body.map((par) => (
            <p key={par} className="text-[14px] leading-relaxed text-ash">
              {par}
            </p>
          ))}
        </div>

        <div className="grid gap-4 p-6">
          {!kit && (
            <>
              <div className="flex items-baseline justify-between gap-4">
                <p className="tag">Hitungannya</p>
                <p className="text-[12px] text-ashdim">ikut berubah saat kenop digeser</p>
              </div>
              <ol className="grid gap-3.5">
                {steps.map((s, i) => (
                  <li key={s.label} className="flex gap-3">
                    <span
                      className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border font-mono text-[11px]"
                      style={{ borderColor: `${room.tint}55`, color: room.tint }}
                    >
                      {i + 1}
                    </span>
                    <span className="grid gap-1">
                      <span className="text-[14px] leading-snug text-starlight">{s.label}</span>
                      <span className="font-mono text-[12px] leading-relaxed text-ashdim">{s.math}</span>
                      <span className="font-mono text-[13px] tabular-nums text-champagne">
                        {s.value}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>

              {reading !== null && (
                <p className="border-t border-rule pt-4 text-[13px] leading-relaxed text-ash">
                  Yang terbaca alat barusan: {level.goal.label}{" "}
                  <span className="font-mono tabular-nums text-quantum">
                    {Number.isFinite(reading) ? reading.toFixed(2) : "tak hingga"} {level.goal.unit}
                  </span>
                  . Hitungan di atas dan simulasinya memang memakai rumus yang sama.
                </p>
              )}
            </>
          )}

          <Link
            href={`/play/${firstMission.id}`}
            onClick={() => play("select")}
            className="btn btn-hot mt-2 w-full"
          >
            Coba misinya
          </Link>
        </div>
      </main>
    </div>
  );
}
