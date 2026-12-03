"use client";

import { toPng } from "html-to-image";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { fmt, hourLabel, MONTHS } from "@/lib/insights";
import { Confetti } from "./fx";
import { EASE_OUT } from "./motion-bits";
import { Avatar, type SlideProps } from "./slides";

type Tile = { bg: string; fg: string };
type Palette = { name: string; bg: string; fg: string; tiles: [Tile, Tile, Tile, Tile, Tile]; heat: string };

const PALETTES: Palette[] = [
  {
    name: "Ember",
    bg: "#ff6a2b",
    fg: "#110d1a",
    heat: "#110d1a",
    tiles: [
      { bg: "#110d1a", fg: "#fff4e6" },
      { bg: "#fff4e6", fg: "#110d1a" },
      { bg: "#ffd84d", fg: "#110d1a" },
      { bg: "#6b4eff", fg: "#fff4e6" },
      { bg: "#ff4f7b", fg: "#110d1a" },
    ],
  },
  {
    name: "Night",
    bg: "#110d1a",
    fg: "#fff4e6",
    heat: "#2fd8a0",
    tiles: [
      { bg: "#ff6a2b", fg: "#110d1a" },
      { bg: "#1d1630", fg: "#fff4e6" },
      { bg: "#2fd8a0", fg: "#110d1a" },
      { bg: "#cbb8ff", fg: "#110d1a" },
      { bg: "#2a1b5e", fg: "#fff4e6" },
    ],
  },
  {
    name: "Violet",
    bg: "#6b4eff",
    fg: "#fff4e6",
    heat: "#ffd84d",
    tiles: [
      { bg: "#ffd84d", fg: "#110d1a" },
      { bg: "#2a1b5e", fg: "#fff4e6" },
      { bg: "#fff4e6", fg: "#110d1a" },
      { bg: "#ff4f7b", fg: "#110d1a" },
      { bg: "#110d1a", fg: "#fff4e6" },
    ],
  },
  {
    name: "Paper",
    bg: "#fff4e6",
    fg: "#110d1a",
    heat: "#ff6a2b",
    tiles: [
      { bg: "#110d1a", fg: "#fff4e6" },
      { bg: "#ff6a2b", fg: "#110d1a" },
      { bg: "#cbb8ff", fg: "#110d1a" },
      { bg: "#2fd8a0", fg: "#110d1a" },
      { bg: "#ffd84d", fg: "#110d1a" },
    ],
  },
];

const PIXEL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export function Summary({ data, ins, avatarSrc }: SlideProps) {
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const palette = PALETTES[paletteIndex];
  const t = data.totals;
  const [a, b, c, d, e] = palette.tiles;

  async function saveImage() {
    if (!cardRef.current) return;
    setStatus("Rendering…");
    try {
      const url = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true, imagePlaceholder: PIXEL });
      const name = `gitlab-wrapped-${data.year}-${data.user.username}.png`;
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ files: [file], title: `My ${data.year} on GitLab` });
      } else {
        const link = document.createElement("a");
        link.href = url;
        link.download = name;
        link.click();
      }
      setStatus("Saved");
    } catch (error) {
      setStatus((error as Error).name === "AbortError" ? null : "Couldn't render the image");
    }
    setTimeout(() => setStatus(null), 2200);
  }

  async function copyLink() {
    const link = `${location.origin}/?u=${encodeURIComponent(data.user.username)}&year=${data.year}`;
    try {
      await navigator.clipboard.writeText(link);
      setStatus("Link copied");
    } catch {
      setStatus(link);
    }
    setTimeout(() => setStatus(null), 2200);
  }

  return (
    <div className="relative flex h-full flex-col items-center px-4 pb-5 pt-[4.5rem]" data-no-nav>
      <Confetti count={80} delay={0.5} />
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: EASE_OUT }}
        className="w-full max-w-[360px] min-h-0 flex-1"
      >
        <div
          ref={cardRef}
          className="flex h-full max-h-[560px] flex-col gap-2 rounded-[22px] p-3 transition-colors duration-300"
          style={{ background: palette.bg, color: palette.fg }}
        >
          <div className="flex items-center gap-3 px-1 pt-1">
            <Avatar src={avatarSrc} name={data.user.name} size={40} background={a.bg} color={a.fg} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[1.35rem] font-extrabold leading-none tracking-[-0.03em]">My {data.year} on GitLab</div>
              <div className="mt-1 truncate font-mono text-[0.7rem] opacity-70">@{data.user.username}</div>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-3 grid-rows-[1.25fr_1fr_1fr] gap-2">
            <Cell tile={a} className="col-span-2" label="Contributions">
              <div className="display-tight text-[3.1rem] font-extrabold">{fmt(t.contributions)}</div>
            </Cell>
            <Cell tile={b} label="Streak">
              <div className="display-tight text-[2.4rem] font-extrabold">{data.longestStreak.length}</div>
              <div className="text-[0.7rem] font-semibold">days</div>
            </Cell>
            <Cell tile={c} label="Commits">
              <Big value={fmt(t.commits)} />
            </Cell>
            <Cell tile={d} label="MRs merged">
              <Big value={fmt(t.mrsMerged)} />
            </Cell>
            <Cell tile={e} label="Reviews">
              <Big value={fmt(t.mrsApproved + t.comments)} />
            </Cell>
            <Cell tile={b} label="Best month">
              <Big value={MONTHS[ins.bestMonth].slice(0, 3)} />
            </Cell>
            <Cell tile={c} label="Peak hour">
              <Big value={hourLabel(ins.peakHour).slice(0, 2) + "h"} />
            </Cell>
            <Cell tile={a} label="Top language">
              <div
                className="truncate font-extrabold leading-tight tracking-[-0.02em]"
                style={{ fontSize: (data.languages[0]?.name.length ?? 0) > 8 ? "0.92rem" : "1.3rem" }}
              >
                {data.languages[0]?.name ?? "—"}
              </div>
            </Cell>
          </div>

          <div className="rounded-[14px] px-3 py-2.5" style={{ background: d.bg, color: d.fg }}>
            <div className="text-[0.55rem] font-mono uppercase tracking-[0.14em] opacity-70">Archetype · {ins.level.name}</div>
            <div className="truncate text-[1.15rem] font-extrabold tracking-[-0.02em]">
              The {ins.clock.name} {ins.role.name}
            </div>
          </div>

          <HeatStrip days={data.days} year={data.year} color={palette.heat} />

          <div className="flex justify-between px-1 pb-0.5 font-mono text-[0.58rem] uppercase tracking-[0.12em] opacity-70">
            <span>{data.host}</span>
            <span>GitLab Wrapped</span>
          </div>
        </div>
      </motion.div>

      <div className="mt-4 flex items-center gap-2.5">
        {PALETTES.map((p, index) => (
          <button
            key={p.name}
            type="button"
            aria-label={`${p.name} colors`}
            aria-pressed={index === paletteIndex}
            onClick={() => setPaletteIndex(index)}
            className="grid h-9 w-9 place-items-center rounded-full transition-transform active:scale-90"
          >
            <span
              className="h-6 w-6 rounded-full transition-[box-shadow]"
              style={{
                background: p.bg,
                boxShadow:
                  index === paletteIndex
                    ? "0 0 0 2px #0b0812, 0 0 0 4px #fff4e6"
                    : "inset 0 0 0 1px rgb(255 244 230 / 0.25)",
              }}
            />
          </button>
        ))}
      </div>

      <div className="mt-3 grid w-full max-w-[360px] grid-cols-2 gap-2">
        <button
          type="button"
          onClick={saveImage}
          className="h-12 rounded-full bg-tangerine font-bold text-ink transition-transform active:scale-[0.97]"
        >
          Save image
        </button>
        <button
          type="button"
          onClick={copyLink}
          className="h-12 rounded-full border border-cream/30 font-bold transition-transform active:scale-[0.97]"
        >
          Copy link
        </button>
      </div>
      <div className="label mt-3 h-4 text-center opacity-70" aria-live="polite">
        {status}
      </div>
    </div>
  );
}

function Cell({ tile, label, className = "", children }: { tile: Tile; label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col justify-between rounded-[14px] p-2.5 ${className}`} style={{ background: tile.bg, color: tile.fg }}>
      <div className="truncate font-mono text-[0.55rem] uppercase tracking-[0.12em] opacity-70">{label}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Big({ value }: { value: string }) {
  return <div className="truncate text-[1.45rem] font-extrabold leading-none tracking-[-0.03em] tabular">{value}</div>;
}

function HeatStrip({ days, year, color }: { days: Record<string, number>; year: number; color: string }) {
  const weeks: number[] = [];
  const start = Date.UTC(year, 0, 1);
  for (let t = start; new Date(t).getUTCFullYear() === year; t += 86_400_000) {
    const week = Math.floor((t - start) / (7 * 86_400_000));
    const key = new Date(t).toISOString().slice(0, 10);
    weeks[week] = (weeks[week] ?? 0) + (days[key] ?? 0);
  }
  const max = Math.max(1, ...weeks);
  return (
    <div className="flex h-7 items-end gap-[2px] px-1">
      {weeks.map((value, index) => (
        <div
          key={index}
          className="flex-1 rounded-[1px]"
          style={{ height: `${Math.max(8, (value / max) * 100)}%`, background: color, opacity: value ? 0.35 + 0.65 * (value / max) : 0.15 }}
        />
      ))}
    </div>
  );
}
