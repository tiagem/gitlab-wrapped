"use client";

import { motion } from "motion/react";
import type { ComponentType, ReactNode, SVGProps } from "react";
import CalendarIcon from "@/components/icons/calendar.svg";
import ChatIcon from "@/components/icons/chat.svg";
import ClockIcon from "@/components/icons/clock.svg";
import CodeIcon from "@/components/icons/code.svg";
import FlameIcon from "@/components/icons/flame.svg";
import FolderIcon from "@/components/icons/folder.svg";
import GitCommitIcon from "@/components/icons/git-commit.svg";
import GitMergeIcon from "@/components/icons/git-merge.svg";
import GridIcon from "@/components/icons/grid.svg";
import PlusMinusIcon from "@/components/icons/plus-minus.svg";
import SparkleIcon from "@/components/icons/sparkle.svg";
import TrophyIcon from "@/components/icons/trophy.svg";
import { duration, fmt, hourLabel, insights, MONTHS, MONTHS_SHORT, shortDate, WEEKDAYS } from "@/lib/insights";
import type { Wrapped } from "@/lib/types";
import { Confetti, Marquee, Slam, Words } from "./fx";
import { CountUp, EASE_OUT, Item, Stagger } from "./motion-bits";

export type Theme = { bg: string; fg: string; accent: string };
export type SlideProps = { data: Wrapped; ins: ReturnType<typeof insights>; avatarSrc: string | null };
export type SlideDef = { key: string; theme: Theme; duration: number | null; energy: number; Component: ComponentType<SlideProps> };

const C = {
  ink: "#110d1a",
  night: "#1d1630",
  cream: "#fff4e6",
  tangerine: "#ff6a2b",
  violet: "#6b4eff",
  plum: "#2a1b5e",
  lilac: "#cbb8ff",
  butter: "#ffd84d",
  mint: "#2fd8a0",
  pink: "#ff4f7b",
};

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

function Shell({
  kicker,
  icon: KickerIcon,
  children,
  footer,
  backdrop,
}: {
  kicker: string;
  icon: Icon;
  children: ReactNode;
  footer?: ReactNode;
  backdrop?: ReactNode;
}) {
  return (
    <div className="relative flex h-full flex-col overflow-hidden px-6 pb-[max(2rem,calc(env(safe-area-inset-bottom)+1rem))] pt-24">
      {backdrop}
      <Stagger className="relative flex flex-1 flex-col">
        <Item className="label flex items-center gap-2 opacity-75">
          <KickerIcon className="size-4 shrink-0" aria-hidden />
          {kicker}
        </Item>
        {children}
      </Stagger>
      {footer}
    </div>
  );
}

function Headline({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <Item className={`mt-3 text-balance text-[2rem] font-semibold leading-[1.02] tracking-[-0.025em] ${className}`}>
      {typeof children === "string" ? <Words text={children} delay={0.15} /> : children}
    </Item>
  );
}

function Intro({ data, avatarSrc }: SlideProps) {
  const first = data.user.name.split(" ")[0] || data.user.username;
  const digits = String(data.year).split("");
  return (
    <div className="relative flex h-full flex-col overflow-hidden px-6 pb-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.25rem))] pt-24">
      <Shards />
      <Stagger className="relative flex flex-1 flex-col">
        <Item className="flex items-center gap-3">
          <Avatar src={avatarSrc} name={data.user.name} size={44} />
          <div className="label opacity-70">@{data.user.username} · {data.host}</div>
        </Item>
        <Item className="mt-8 text-[2.2rem] font-semibold leading-[1.02] tracking-[-0.03em]">
          Hey {first}.<br />
          <span className="opacity-60">Here&apos;s your year on GitLab.</span>
        </Item>
      </Stagger>
      <div className="relative grid w-fit grid-cols-2 gap-x-3 leading-none">
        {digits.map((digit, index) => (
          <motion.span
            key={index}
            className="display-tight text-[min(10rem,36cqw)] font-extrabold"
            style={{ color: index < 2 ? C.cream : C.tangerine }}
            initial={{ y: 80, opacity: 0, rotate: index % 2 ? 6 : -6 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", duration: 0.9, bounce: 0.3, delay: 0.35 + index * 0.09 }}
          >
            {digit}
          </motion.span>
        ))}
      </div>
      <motion.div
        className="label relative mt-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0.35, 0.9, 0.35] }}
        transition={{ delay: 1.4, duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      >
        Tap to start →
      </motion.div>
    </div>
  );
}

function Shards() {
  const shapes = [
    { color: C.tangerine, points: "0,0 100,40 30,100", x: "62%", y: "8%", size: 120, r: 18 },
    { color: C.pink, points: "0,30 100,0 70,100", x: "78%", y: "34%", size: 70, r: -24 },
    { color: C.violet, points: "50,0 100,100 0,80", x: "-10%", y: "36%", size: 96, r: 12 },
    { color: C.butter, points: "0,0 100,50 0,100", x: "70%", y: "58%", size: 44, r: 40 },
  ];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {shapes.map((shape, index) => (
        <motion.svg
          key={index}
          viewBox="0 0 100 100"
          className="absolute"
          style={{ left: shape.x, top: shape.y, width: shape.size, height: shape.size }}
          initial={{ opacity: 0, scale: 0.4, rotate: shape.r - 40 }}
          animate={{ opacity: 0.9, scale: 1, rotate: shape.r, y: [0, -8, 0] }}
          transition={{
            opacity: { delay: 0.1 + index * 0.08, duration: 0.5 },
            scale: { type: "spring", bounce: 0.35, duration: 0.9, delay: 0.1 + index * 0.08 },
            rotate: { type: "spring", bounce: 0.35, duration: 0.9, delay: 0.1 + index * 0.08 },
            y: { duration: 5 + index, repeat: Infinity, ease: "easeInOut" },
          }}
        >
          <polygon points={shape.points} fill={shape.color} />
        </motion.svg>
      ))}
    </div>
  );
}

export function Avatar({ src, name, size, background = C.tangerine, color = C.ink }: { src: string | null; name: string; size: number; background?: string; color?: string }) {
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-full font-bold"
      style={{ width: size, height: size, fontSize: size * 0.38, background, color }}
    >
      <span>{initials}</span>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          crossOrigin="anonymous"
          className="absolute inset-0 h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      ) : null}
    </div>
  );
}

function BigNumber({ data }: SlideProps) {
  const t = data.totals;
  return (
    <Shell kicker="The big number" icon={TrophyIcon} backdrop={<Marquee text="git commit · git push ·" />}>
      <Headline>You showed up. A lot.</Headline>
      <Item className="mt-auto">
        <Slam className="display-tight font-extrabold" delay={0.6}>
          <div style={{ fontSize: bigSize(t.contributions) }}>
            <CountUp value={t.contributions} delay={0.7} />
          </div>
        </Slam>
        <div className="mt-2 text-xl font-medium">contributions in {data.year}</div>
      </Item>
      <Item className="mt-8 grid grid-cols-3 gap-2 border-t border-current/20 pt-4">
        <MiniStat label="Commits" value={t.commits} />
        <MiniStat label="Pushes" value={t.pushes} />
        <MiniStat label="Projects" value={t.projects} />
      </Item>
    </Shell>
  );
}

function bigSize(value: number) {
  const length = fmt(value).length;
  if (length <= 3) return "min(10rem, 40cqw)";
  if (length <= 5) return "min(8.5rem, 30cqw)";
  return "min(6.5rem, 23cqw)";
}

function MiniStat({ label, value, suffix }: { label: string; value: number; suffix?: string }) {
  return (
    <div>
      <div className="text-2xl font-bold tabular">
        <CountUp value={value} delay={0.9} duration={1.2} />
        {suffix}
      </div>
      <div className="label mt-1 opacity-70">{label}</div>
    </div>
  );
}

function Calendar({ data }: SlideProps) {
  const cells = yearCells(data.year, data.days);
  const max = Math.max(1, ...cells.map((c) => c.count));
  const weeks = Math.ceil(cells.length / 7);
  return (
    <Shell kicker="Consistency" icon={CalendarIcon}>
      <Headline>
        Active on <CountUp value={data.activeDays} duration={1.2} /> days this year.
      </Headline>
      <Item className="my-auto py-6">
        <div className="grid grid-flow-col gap-[2px]" style={{ gridTemplateRows: "repeat(7, 1fr)", gridTemplateColumns: `repeat(${weeks}, 1fr)` }}>
          {cells.map((cell, index) => (
            <motion.div
              key={index}
              className="aspect-square rounded-[1.5px]"
              style={{
                background: cell.count === 0 ? "rgba(255,244,230,0.12)" : cell.inYear ? C.butter : "transparent",
                opacity: cell.count === 0 ? 1 : 0.35 + 0.65 * Math.sqrt(cell.count / max),
                visibility: cell.inYear ? "visible" : "hidden",
              }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5 + Math.floor(index / 7) * 0.018, duration: 0.3, ease: EASE_OUT }}
            />
          ))}
        </div>
        <div className="label mt-2 flex justify-between opacity-60">
          <span>Jan</span>
          <span>Jul</span>
          <span>Dec</span>
        </div>
      </Item>
      <Item>
        <div className="label flex items-center gap-2 opacity-75">
          <FlameIcon className="size-4 shrink-0" aria-hidden />
          Longest streak
        </div>
        <Slam className="display-tight mt-2 text-[5.5rem] font-extrabold" delay={1.1}>
          <CountUp value={data.longestStreak.length} delay={1.2} />
          <span className="ml-2 text-3xl font-semibold tracking-normal">days</span>
        </Slam>
        {data.longestStreak.start ? (
          <div className="label mt-1 opacity-80">
            {shortDate(data.longestStreak.start)} → {shortDate(data.longestStreak.end)}
          </div>
        ) : null}
      </Item>
      {data.busiestDay.date ? (
        <Item className="mt-6 border-t border-current/20 pt-4 text-[1.05rem]">
          Biggest day: <b>{shortDate(data.busiestDay.date)}</b>, with {fmt(data.busiestDay.count)} contributions.
        </Item>
      ) : null}
    </Shell>
  );
}

function yearCells(year: number, days: Record<string, number>) {
  const start = Date.UTC(year, 0, 1);
  const lead = (new Date(start).getUTCDay() + 6) % 7;
  const cells: { count: number; inYear: boolean }[] = Array.from({ length: lead }, () => ({ count: 0, inYear: false }));
  for (let t = start; new Date(t).getUTCFullYear() === year; t += 86_400_000) {
    const key = new Date(t).toISOString().slice(0, 10);
    cells.push({ count: days[key] ?? 0, inYear: true });
  }
  return cells;
}

function Months({ data, ins }: SlideProps) {
  const max = Math.max(1, ...data.months);
  const currentMonth = new Date().getFullYear() === data.year ? new Date().getMonth() : 11;
  const lived = data.months.slice(0, currentMonth + 1);
  const quiet = lived.length > 2 ? lived.indexOf(Math.min(...lived)) : -1;
  return (
    <Shell kicker="Month by month" icon={GridIcon}>
      <Headline>{`${MONTHS[ins.bestMonth]} hit different.`}</Headline>
      <Item className="mt-2 text-lg opacity-75">
        {fmt(data.months[ins.bestMonth])} contributions
        {data.commitMonths[ins.bestMonth] ? `, ${fmt(data.commitMonths[ins.bestMonth])} commits` : ""}.
      </Item>
      <div className="mt-auto grid grid-cols-4 gap-2">
        {data.months.map((value, index) => {
          const best = index === ins.bestMonth;
          const scale = value ? 0.18 + 0.82 * Math.sqrt(value / max) : 0.08;
          return (
            <div key={index}>
              <div className="relative aspect-square rounded-[10px] bg-ink/[0.07]">
                <motion.div
                  className="absolute inset-0 m-auto rounded-[8px]"
                  style={{ width: `${scale * 100}%`, height: `${scale * 100}%`, background: best ? C.tangerine : C.ink }}
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", bounce: 0.35, duration: 0.8, delay: 0.5 + index * 0.06 }}
                />
              </div>
              <div className={`mt-1 font-mono text-[0.6rem] uppercase ${best ? "font-bold" : "opacity-70"}`}>{MONTHS_SHORT[index]}</div>
            </div>
          );
        })}
      </div>
      {quiet >= 0 && quiet !== ins.bestMonth ? (
        <Item className="mt-6 border-t border-current/20 pt-4 text-[1.05rem]">
          {MONTHS[quiet]} was the quiet one. Hopefully a holiday.
        </Item>
      ) : null}
    </Shell>
  );
}

function Rhythm({ data, ins }: SlideProps) {
  const max = Math.max(1, ...data.hours);
  return (
    <Shell kicker="Your clock" icon={ClockIcon}>
      <Item className="mt-3 text-[3.2rem] font-extrabold leading-[0.95] tracking-[-0.035em]" >
        <span style={{ color: C.mint }}>
          <Words text={ins.clock.name} delay={0.2} />
        </span>
      </Item>
      <Item className="mt-3 text-lg opacity-80">{ins.clock.line}</Item>
      <Item className="mt-auto">
        <div className="flex h-36 items-end gap-[3px]">
          {data.hours.map((value, hour) => (
            <motion.div
              key={hour}
              className="flex-1 origin-bottom rounded-t-[3px]"
              style={{ height: `${Math.max(2, (value / max) * 100)}%`, background: hour === ins.peakHour ? C.mint : "rgba(255,244,230,0.22)" }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: 0.6 + hour * 0.025, duration: 0.5, ease: EASE_OUT }}
            />
          ))}
        </div>
        <div className="label mt-2 flex justify-between opacity-60">
          <span>00h</span>
          <span>06h</span>
          <span>12h</span>
          <span>18h</span>
          <span>23h</span>
        </div>
        <div className="mt-4 text-[1.05rem]">
          Most active around <b>{hourLabel(ins.peakHour)}</b>.
        </div>
      </Item>
      <Item className="mt-6 border-t border-current/20 pt-4">
        <div className="flex gap-1.5">
          {WEEKDAYS.map((day, index) => (
            <div
              key={day}
              className="grid h-9 flex-1 place-items-center rounded-full text-sm font-bold"
              style={
                index === ins.bestWeekday
                  ? { background: C.mint, color: C.ink }
                  : { background: "rgba(255,244,230,0.08)", opacity: 0.6 + (0.4 * data.weekdays[index]) / Math.max(1, data.weekdays[ins.bestWeekday]) }
              }
            >
              {day[0]}
            </div>
          ))}
        </div>
        <div className="mt-3 text-[1.05rem]">
          {WEEKDAYS[ins.bestWeekday]}s are your day.{" "}
          {data.weekendShare < 0.05 ? "Weekends stayed off-limits." : `${Math.round(data.weekendShare * 100)}% of it happened on weekends.`}
        </div>
      </Item>
    </Shell>
  );
}

function MergeRequests({ data }: SlideProps) {
  const t = data.totals;
  const rows = [
    { label: "Opened", value: t.mrsOpened },
    { label: "Merged", value: t.mrsMerged },
    { label: "Approved", value: t.mrsApproved },
  ];
  return (
    <Shell kicker="Merge requests" icon={GitMergeIcon} backdrop={<Marquee text="merge · approve · ship ·" opacity={0.09} />}>
      <Headline>Merge, review, repeat.</Headline>
      <div className="mt-auto">
        {rows.map((row, index) => (
          <Item key={row.label} className="flex items-baseline justify-between border-b border-current/25 py-3">
            <span className="text-xl font-medium">{row.label}</span>
            <span className="display-tight text-[4.2rem] font-extrabold">
              <CountUp value={row.value} delay={0.5 + index * 0.2} />
            </span>
          </Item>
        ))}
      </div>
      {data.mergeTime ? (
        <Item className="mt-5 text-[1.05rem]">
          Your merge requests waited <b>{duration(data.mergeTime.medianHours)}</b> to merge (median). The fastest went in after{" "}
          {duration(data.mergeTime.fastestMinutes / 60)}.
        </Item>
      ) : null}
    </Shell>
  );
}

function Conversation({ data }: SlideProps) {
  const t = data.totals;
  return (
    <Shell kicker="Talking it through" icon={ChatIcon} backdrop={<Marquee text="LGTM · nit: · +1 · ship it ·" opacity={0.1} />}>
      <Headline>
        {data.reviewedMrs ? (
          <>
            You were a reviewer on <CountUp value={data.reviewedMrs} duration={1} /> merge requests.
          </>
        ) : (
          <>You kept the conversation going.</>
        )}
      </Headline>
      <Item className="mt-auto">
        <Slam className="display-tight font-extrabold" delay={0.6}>
          <div style={{ fontSize: bigSize(t.comments) }}>
            <CountUp value={t.comments} delay={0.7} />
          </div>
        </Slam>
        <div className="mt-1 text-xl font-medium">comments left on merge requests and issues</div>
      </Item>
      <Item className="mt-8 grid grid-cols-2 gap-2 border-t border-current/25 pt-4">
        <MiniStat label="Issues opened" value={t.issuesOpened} />
        <MiniStat label="Issues closed" value={t.issuesClosed} />
      </Item>
    </Shell>
  );
}

function CommitVibe({ data }: SlideProps) {
  const total = data.commitTypes.reduce((sum, c) => sum + c.count, 0);
  const top = data.commitTypes.find((c) => c.type !== "other");
  const max = Math.max(1, ...data.commitTypes.map((c) => c.count));
  return (
    <Shell
      kicker="Commit messages"
      icon={GitCommitIcon}
      backdrop={<Marquee text="fix: feat: chore: refactor: docs:" opacity={0.06} />}
      footer={<div className="label mt-4 opacity-50">From the latest commit of each push</div>}
    >
      <Headline>
        {top ? (
          <>
            You started <span style={{ color: C.violet }}>{top.count}</span> commits with &ldquo;{top.type}&rdquo;.
          </>
        ) : (
          <>You keep your commit messages freestyle.</>
        )}
      </Headline>
      <div className="mt-auto space-y-2.5">
        {data.commitTypes.slice(0, 6).map((c, index) => (
          <Item key={c.type} className="flex items-center gap-3">
            <span className="w-20 font-mono text-sm">{c.type}</span>
            <div className="relative h-7 flex-1 overflow-hidden rounded-full bg-ink/8">
              <motion.div
                className="absolute inset-y-0 left-0 origin-left rounded-full"
                style={{ width: `${(c.count / max) * 100}%`, background: index === 0 ? C.violet : C.ink }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.6 + index * 0.08, duration: 0.8, ease: EASE_OUT }}
              />
            </div>
            <span className="w-10 text-right text-sm font-bold tabular">{Math.round((c.count / total) * 100)}%</span>
          </Item>
        ))}
      </div>
      {data.favoriteWord ? (
        <Item className="mt-6 flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-cream">
          <span className="label opacity-70">Favorite word</span>
          <span className="text-xl font-bold">
            {data.favoriteWord.word} <span className="font-mono text-sm opacity-60">×{data.favoriteWord.count}</span>
          </span>
        </Item>
      ) : null}
    </Shell>
  );
}

const DIFF_ROWS = [
  { kind: "ctx", width: 62, indent: 0 },
  { kind: "del", width: 48, indent: 1 },
  { kind: "del", width: 71, indent: 1 },
  { kind: "add", width: 55, indent: 1 },
  { kind: "add", width: 80, indent: 2 },
  { kind: "add", width: 38, indent: 2 },
  { kind: "ctx", width: 44, indent: 1 },
  { kind: "add", width: 66, indent: 1 },
  { kind: "ctx", width: 22, indent: 0 },
] as const;

function LinesOfCode({ data }: SlideProps) {
  const code = data.code!;
  const total = Math.max(1, code.additions + code.deletions);
  const net = code.additions - code.deletions;
  return (
    <Shell kicker="Lines of code" icon={PlusMinusIcon} footer={<div className="label mt-4 opacity-45">From your commits in your most active projects</div>}>
      <Headline>{`You wrote ${fmt(code.additions)} lines of code.`}</Headline>
      <Item className="mt-2 text-lg opacity-75">
        {net >= 0 ? `And deleted ${fmt(code.deletions)}. Net: +${fmt(net)}.` : `And deleted even more. Net: ${fmt(net)}. Tidy.`}
      </Item>

      <div className="my-auto overflow-hidden rounded-2xl bg-cream/[0.04] py-2 font-mono text-[0.7rem] ring-1 ring-cream/10 [@media(max-height:720px)]:my-4">
        {DIFF_ROWS.map((row, index) => (
          <motion.div
            key={index}
            className={`flex items-center gap-2 py-[3px] pr-3 ${index >= 5 ? "[@media(max-height:720px)]:hidden" : ""}`}
            style={{ background: row.kind === "add" ? "rgba(47,216,160,0.13)" : row.kind === "del" ? "rgba(255,79,123,0.13)" : "transparent" }}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 + index * 0.09, duration: 0.4, ease: EASE_OUT }}
          >
            <span className="w-7 text-right opacity-35 tabular">{index + 41}</span>
            <span className="w-2" style={{ color: row.kind === "add" ? C.mint : row.kind === "del" ? C.pink : "transparent" }}>
              {row.kind === "add" ? "+" : row.kind === "del" ? "−" : " "}
            </span>
            <motion.span
              className="h-[7px] origin-left rounded-full"
              style={{
                width: `${row.width}%`,
                marginLeft: row.indent * 12,
                background: row.kind === "add" ? C.mint : row.kind === "del" ? C.pink : "rgba(255,244,230,0.3)",
                opacity: row.kind === "ctx" ? 1 : 0.85,
              }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.6 + index * 0.09, duration: 0.5, ease: EASE_OUT }}
            />
          </motion.div>
        ))}
      </div>

      <Item className="grid grid-cols-2 gap-3">
        <div>
          <div className="display-tight text-[min(3.4rem,14cqw)] font-extrabold" style={{ color: C.mint }}>
            +<CountUp value={code.additions} delay={1.2} />
          </div>
          <div className="label mt-1 opacity-70">Added</div>
        </div>
        <div className="text-right">
          <div className="display-tight text-[min(3.4rem,14cqw)] font-extrabold" style={{ color: C.pink }}>
            −<CountUp value={code.deletions} delay={1.35} />
          </div>
          <div className="label mt-1 opacity-70">Deleted</div>
        </div>
      </Item>
      <Item className="mt-3 flex h-2 overflow-hidden rounded-full">
        <motion.div
          className="h-full origin-left"
          style={{ width: `${(code.additions / total) * 100}%`, background: C.mint }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 1.4, duration: 0.9, ease: EASE_OUT }}
        />
        <motion.div
          className="h-full origin-right"
          style={{ width: `${(code.deletions / total) * 100}%`, background: C.pink }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 1.4, duration: 0.9, ease: EASE_OUT }}
        />
      </Item>
      {code.biggest ? (
        <Item className="mt-5 border-t border-current/15 pt-4 text-[0.98rem] leading-snug">
          Biggest commit: <b className="break-words">&ldquo;{code.biggest.title}&rdquo;</b>{" "}
          <span className="font-mono text-sm">
            <span style={{ color: C.mint }}>+{fmt(code.biggest.additions)}</span>{" "}
            <span style={{ color: C.pink }}>−{fmt(code.biggest.deletions)}</span>
          </span>
        </Item>
      ) : null}
    </Shell>
  );
}

function Projects({ data }: SlideProps) {
  const max = Math.max(1, ...data.projects.map((p) => p.contributions));
  const favorite = data.projects[0];
  return (
    <Shell kicker="Where you lived" icon={FolderIcon}>
      <Headline>
        {data.totals.projects} projects. <span style={{ color: C.butter }}>{favorite.name}</span> got most of you.
      </Headline>
      <div className="mt-auto space-y-4">
        {data.projects.map((project, index) => (
          <Item key={project.id}>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-sm opacity-50">{index + 1}</span>
              <span className="min-w-0 flex-1 truncate text-lg font-semibold">{project.name}</span>
              <span className="font-mono text-sm tabular opacity-80">{fmt(project.contributions)}</span>
            </div>
            <div className="ml-6 mt-1.5 h-1.5 overflow-hidden rounded-full bg-cream/10">
              <motion.div
                className="h-full origin-left rounded-full"
                style={{ width: `${(project.contributions / max) * 100}%`, background: index === 0 ? C.butter : C.lilac }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.7 + index * 0.1, duration: 0.8, ease: EASE_OUT }}
              />
            </div>
            <div className="ml-6 mt-1 truncate font-mono text-[0.7rem] opacity-45">{project.path}</div>
          </Item>
        ))}
      </div>
    </Shell>
  );
}

const LANG_COLORS = [C.ink, C.violet, C.pink, C.tangerine, C.cream];

function Languages({ data }: SlideProps) {
  const top = data.languages[0];
  return (
    <Shell kicker="Languages" icon={CodeIcon} footer={<div className="label mt-4 opacity-50">Weighted by your activity in each project</div>}>
      <Headline>
        Mostly <span className="underline decoration-[0.12em] underline-offset-[0.12em]">{top.name}</span>.
      </Headline>
      <Item className="mt-2 text-lg opacity-75">{Math.round(top.share * 100)}% of where you worked.</Item>
      <Item className="mt-auto">
        <div className="flex h-14 overflow-hidden rounded-2xl">
          {data.languages.map((lang, index) => (
            <motion.div
              key={lang.name}
              className="h-full origin-left"
              style={{ width: `${lang.share * 100}%`, background: LANG_COLORS[index] }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.5 + index * 0.12, duration: 0.7, ease: EASE_OUT }}
            />
          ))}
        </div>
      </Item>
      <div className="mt-6 space-y-3">
        {data.languages.map((lang, index) => (
          <Item key={lang.name} className="flex items-center gap-3 border-b border-ink/15 pb-3">
            <span className="h-3.5 w-3.5 rounded-full ring-1 ring-ink/30" style={{ background: LANG_COLORS[index] }} />
            <span className="flex-1 text-xl font-semibold">{lang.name}</span>
            <span className="font-mono text-sm tabular">{Math.round(lang.share * 100)}%</span>
          </Item>
        ))}
      </div>
    </Shell>
  );
}

function Archetype({ data, ins }: SlideProps) {
  return (
    <div className="relative flex h-full flex-col overflow-hidden px-6 pb-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.25rem))] pt-24">
      <motion.div
        aria-hidden
        className="absolute -left-24 top-24 h-80 w-80 rounded-full blur-3xl"
        style={{ background: C.violet }}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 0.55, scale: 1 }}
        transition={{ duration: 1.6, ease: EASE_OUT }}
      />
      <motion.div
        aria-hidden
        className="absolute -right-24 bottom-24 h-72 w-72 rounded-full blur-3xl"
        style={{ background: C.tangerine }}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 0.45, scale: 1 }}
        transition={{ duration: 1.6, delay: 0.2, ease: EASE_OUT }}
      />
      <Confetti count={46} delay={1.3} />
      <Stagger className="relative flex flex-1 flex-col" delay={0.2}>
        <Item className="label flex items-center gap-2 opacity-75">
          <SparkleIcon className="size-4 shrink-0" aria-hidden />
          Your {data.year} archetype
        </Item>
        <Item className="mt-auto text-xl opacity-70">You are</Item>
        <div className="display-tight mt-2 text-[min(4.2rem,17cqw)] font-extrabold">
          <Words text={`The ${ins.clock.name}`} delay={0.7} />
        </div>
        <div className="display-tight text-[min(4.2rem,17cqw)] font-extrabold" style={{ color: C.tangerine }}>
          <Slam delay={1.15}>{ins.role.name}</Slam>
        </div>
        <Item className="mt-5 text-lg opacity-85">{ins.role.line}</Item>
        <Item className="mt-8 inline-flex w-fit items-center gap-2 rounded-full border border-cream/30 px-4 py-2">
          <span className="label opacity-70">Level</span>
          <span className="font-bold">{ins.level.name}</span>
        </Item>
      </Stagger>
    </div>
  );
}

export function buildSlides(data: Wrapped, Summary: ComponentType<SlideProps>): SlideDef[] {
  const t = data.totals;
  const slides: (SlideDef | false)[] = [
    { key: "intro", theme: { bg: C.ink, fg: C.cream, accent: C.tangerine }, energy: 0, duration: 6000, Component: Intro },
    { key: "big", theme: { bg: C.tangerine, fg: C.ink, accent: C.cream }, energy: 1, duration: 7000, Component: BigNumber },
    t.contributions > 0 && { key: "calendar", theme: { bg: C.violet, fg: C.cream, accent: C.butter }, energy: 1, duration: 9000, Component: Calendar },
    t.contributions > 0 && { key: "months", theme: { bg: C.butter, fg: C.ink, accent: C.tangerine }, energy: 2, duration: 7500, Component: Months },
    t.contributions > 0 && { key: "rhythm", theme: { bg: C.night, fg: C.cream, accent: C.mint }, energy: 2, duration: 8500, Component: Rhythm },
    t.mrsOpened + t.mrsMerged + t.mrsApproved > 0 && {
      key: "mrs",
      energy: 2,
      theme: { bg: C.mint, fg: C.ink, accent: C.ink },
      duration: 8000,
      Component: MergeRequests,
    },
    t.comments + t.issuesOpened + t.issuesClosed + (data.reviewedMrs ?? 0) > 0 && {
      key: "conversation",
      energy: 2,
      theme: { bg: C.pink, fg: C.ink, accent: C.cream },
      duration: 7500,
      Component: Conversation,
    },
    data.commitTypes.length > 0 && { key: "commits", theme: { bg: C.cream, fg: C.ink, accent: C.violet }, energy: 3, duration: 8000, Component: CommitVibe },
    data.code !== null && data.code.commits > 0 && {
      key: "code",
      theme: { bg: "#0d0a14", fg: C.cream, accent: C.mint },
      energy: 3,
      duration: 9000,
      Component: LinesOfCode,
    },
    data.projects.length > 0 && { key: "projects", theme: { bg: C.plum, fg: C.cream, accent: C.butter }, energy: 3, duration: 8500, Component: Projects },
    data.languages.length > 0 && { key: "languages", theme: { bg: C.lilac, fg: C.ink, accent: C.violet }, energy: 3, duration: 7500, Component: Languages },
    t.contributions > 0 && { key: "archetype", theme: { bg: C.ink, fg: C.cream, accent: C.tangerine }, energy: 3, duration: 7000, Component: Archetype },
    { key: "summary", theme: { bg: "#0b0812", fg: C.cream, accent: C.tangerine }, energy: 2, duration: null, Component: Summary },
  ];
  return slides.filter(Boolean) as SlideDef[];
}

