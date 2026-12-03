"use client";

import { toPng } from "html-to-image";
import { motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { fmt, hourLabel, MONTHS } from "@/lib/insights";
import DownloadIcon from "@/components/icons/download.svg";
import LinkIcon from "@/components/icons/link.svg";
import { Confetti } from "./fx";
import { MergeGlyph } from "./MergeGlyph";
import type { SlideProps } from "./slides";

type Paper = { name: string; paper: string; ink: string };

const PAPERS: Paper[] = [
  { name: "Receipt", paper: "#fff4e6", ink: "#110d1a" },
  { name: "Tangerine", paper: "#ff6a2b", ink: "#110d1a" },
  { name: "Violet", paper: "#6b4eff", ink: "#fff4e6" },
  { name: "Mint", paper: "#2fd8a0", ink: "#110d1a" },
];

const PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export function Summary({ data, ins }: SlideProps) {
  const [paperIndex, setPaperIndex] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);

  useEffect(() => {
    const slot = slotRef.current;
    const receipt = receiptRef.current;
    if (!slot || !receipt) return;
    const measure = () => setFit(Math.min(1, (slot.clientHeight - 6) / receipt.offsetHeight));
    const observer = new ResizeObserver(measure);
    observer.observe(slot);
    observer.observe(receipt);
    return () => observer.disconnect();
  }, []);
  const paper = PAPERS[paperIndex];
  const t = data.totals;

  async function saveImage() {
    if (!receiptRef.current) return;
    setStatus("Printing…");
    try {
      const url = await toPng(receiptRef.current, { pixelRatio: 3, cacheBust: true, imagePlaceholder: PIXEL });
      const name = `merged-${data.year}-${data.user.username}.png`;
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
      setStatus((error as Error).name === "AbortError" ? null : "Couldn't save the image");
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

  const rows: [string, string][] = [
    ["Contributions", fmt(t.contributions)],
    ["Commits pushed", fmt(t.commits)],
    ["MRs opened", fmt(t.mrsOpened)],
    ["MRs merged", fmt(t.mrsMerged)],
    ["Approvals", fmt(t.mrsApproved)],
    ["Comments", fmt(t.comments)],
    ...(data.code ? ([["Lines + / −", `+${fmt(data.code.additions)} −${fmt(data.code.deletions)}`]] as [string, string][]) : []),
    ["Active days", fmt(data.activeDays)],
    ["Longest streak", `${data.longestStreak.length} d`],
  ];
  const facts: [string, string][] = [
    ["Best month", MONTHS[ins.bestMonth]],
    ["Peak hour", hourLabel(ins.peakHour)],
    ["Top language", data.languages[0]?.name ?? "n/a"],
    ["Top project", data.projects[0]?.name ?? "n/a"],
  ];

  return (
    <div
      className="relative flex h-full flex-col items-center px-5 pb-[max(1.25rem,calc(env(safe-area-inset-bottom)+0.5rem))] pt-[4.6rem]"
      data-no-nav
    >
      <Confetti count={70} delay={1.6} />

      <div className="relative w-full max-w-[330px] min-h-0 flex-1">
        <div aria-hidden className="absolute inset-x-[-8px] top-0 z-10 h-2.5 rounded-full bg-black shadow-[0_1px_0_rgba(255,255,255,0.08)]" />
        <div ref={slotRef} className="h-full overflow-hidden pt-1">
          <motion.div initial={{ y: "-102%" }} animate={{ y: "0%" }} transition={{ duration: 1.6, ease: [0.45, 0, 0.2, 1], delay: 0.25 }}>
            <div style={{ transform: `scale(${fit})`, transformOrigin: "top center" }}>
            <div ref={receiptRef} className="font-mono" style={{ color: paper.ink }}>
              <div className="px-5 pb-4 pt-5 transition-colors duration-300" style={{ background: paper.paper }}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-display text-[1.7rem] font-extrabold leading-none tracking-[-0.04em]">Merged.</div>
                    <div className="mt-1 text-[0.6rem] uppercase tracking-[0.16em] opacity-70">Year receipt · {data.year}</div>
                  </div>
                  <MergeGlyph color={paper.ink} size={30} />
                </div>
                <div className="mt-3 truncate text-[0.66rem] opacity-80">
                  @{data.user.username} · {data.host}
                </div>

                <Rule />
                <div className="space-y-[3px] text-[0.68rem]">
                  {rows.map(([label, value]) => (
                    <Line key={label} label={label} value={value} />
                  ))}
                </div>
                <Rule />
                <div className="space-y-[3px] text-[0.68rem]">
                  {facts.map(([label, value]) => (
                    <Line key={label} label={label} value={value} />
                  ))}
                </div>
                <Rule double />

                <div className="flex items-end justify-between">
                  <span className="text-[0.7rem] font-bold uppercase tracking-[0.1em]">Total</span>
                  <span className="font-display text-[2.3rem] font-extrabold leading-none tracking-[-0.04em] tabular">{fmt(t.contributions)}</span>
                </div>
                <div
                  className="mt-2 truncate rounded-[3px] px-2 py-1.5 text-center text-[0.66rem] font-bold uppercase tracking-[0.08em] transition-colors duration-300"
                  style={{ background: paper.ink, color: paper.paper }}
                >
                  The {ins.clock.name} {ins.role.name}
                </div>

                <Barcode days={data.days} year={data.year} color={paper.ink} />
                <div className="mt-2 text-center text-[0.56rem] uppercase tracking-[0.22em] opacity-70">Thanks for shipping</div>
              </div>
              <Zigzag color={paper.paper} />
            </div>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1">
        {PAPERS.map((p, index) => (
          <button
            key={p.name}
            type="button"
            aria-label={`${p.name} paper`}
            aria-pressed={index === paperIndex}
            onClick={() => setPaperIndex(index)}
            className="grid h-11 w-11 place-items-center rounded-full transition-transform active:scale-90"
          >
            <span
              className="h-6 w-6 rounded-[6px] transition-[box-shadow]"
              style={{
                background: p.paper,
                boxShadow: index === paperIndex ? "0 0 0 2px #0b0812, 0 0 0 4px #fff4e6" : "inset 0 0 0 1px rgb(255 244 230 / 0.25)",
              }}
            />
          </button>
        ))}
      </div>

      <div className="mt-3 grid w-full max-w-[330px] grid-cols-2 gap-2">
        <ActionButton primary onClick={saveImage}>
          <DownloadIcon className="size-4" aria-hidden />
          Save receipt
        </ActionButton>
        <ActionButton onClick={copyLink}>
          <LinkIcon className="size-4" aria-hidden />
          Copy link
        </ActionButton>
      </div>
      <div className="label mt-3 h-4 text-center opacity-70" aria-live="polite">
        {status}
      </div>
    </div>
  );
}

function ActionButton({ children, onClick, primary }: { children: ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-12 items-center justify-center gap-2 rounded-[12px] font-mono text-[0.74rem] font-bold uppercase tracking-[0.12em] transition-transform active:scale-[0.97] ${
        primary ? "bg-cream text-ink" : "border border-cream/30 text-cream"
      }`}
    >
      {children}
    </button>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1.5 uppercase">
      <span className="shrink-0">{label}</span>
      <span className="min-w-2 flex-1 -translate-y-[3px] border-b border-dotted border-current opacity-40" />
      <span className="max-w-[48%] truncate font-bold tabular">{value}</span>
    </div>
  );
}

function Rule({ double }: { double?: boolean }) {
  return <div className={`my-3 border-current opacity-50 ${double ? "h-[5px] border-y" : "border-t border-dashed"}`} />;
}

function Zigzag({ color }: { color: string }) {
  return (
    <div
      aria-hidden
      className="h-2.5"
      style={{
        backgroundImage: `linear-gradient(135deg, ${color} 50%, transparent 50%), linear-gradient(225deg, ${color} 50%, transparent 50%)`,
        backgroundSize: "12px 12px",
        backgroundRepeat: "repeat-x",
      }}
    />
  );
}

function Barcode({ days, year, color }: { days: Record<string, number>; year: number; color: string }) {
  const weeks: number[] = [];
  const start = Date.UTC(year, 0, 1);
  for (let t = start; new Date(t).getUTCFullYear() === year; t += 86_400_000) {
    const week = Math.floor((t - start) / (7 * 86_400_000));
    const key = new Date(t).toISOString().slice(0, 10);
    weeks[week] = (weeks[week] ?? 0) + (days[key] ?? 0);
  }
  const max = Math.max(1, ...weeks);
  return (
    <div className="mt-4 flex h-11 items-stretch justify-between" role="img" aria-label="Weekly activity as a barcode">
      {weeks.map((value, index) => (
        <div key={index} style={{ width: value ? 1 + Math.round((value / max) * 3) : 1, background: color, opacity: value ? 1 : 0.25 }} />
      ))}
    </div>
  );
}
