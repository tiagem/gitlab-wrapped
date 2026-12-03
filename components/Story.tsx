"use client";

import { animate, AnimatePresence, motion, useMotionValue, useTransform, type MotionValue, type Variants } from "motion/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
  type ReactNode,
} from "react";
import { insights } from "@/lib/insights";
import ArrowLeftIcon from "@/components/icons/arrow-left.svg";
import ArrowRightIcon from "@/components/icons/arrow-right.svg";
import PauseIcon from "@/components/icons/pause.svg";
import PlayIcon from "@/components/icons/play.svg";
import RotateCcwIcon from "@/components/icons/rotate-ccw.svg";
import SpeakerWaveIcon from "@/components/icons/speaker-wave.svg";
import SpeakerXIcon from "@/components/icons/speaker-x.svg";
import XIcon from "@/components/icons/x.svg";
import { music } from "@/lib/music";
import type { Wrapped } from "@/lib/types";
import { EASE_OUT } from "./motion-bits";
import { buildSlides } from "./slides";
import { MergeGlyph } from "./MergeGlyph";
import { Summary } from "./Summary";

const HOLD_MS = 180;
const LOCK_PX = 10;
const SWIPE_DISTANCE = 0.22;
const SWIPE_VELOCITY = 450;
const CLOSE_DISTANCE = 140;
const CLOSE_VELOCITY = 650;
const EDGE_RESISTANCE = 0.2;
const SPRING = { type: "spring", stiffness: 520, damping: 44 } as const;

type Sample = { t: number; x: number; y: number };
type Gesture = {
  startX: number;
  startY: number;
  left: number;
  top: number;
  width: number;
  height: number;
  axis: "x" | "y" | null;
  samples: Sample[];
  noTap: boolean;
  wasPaused: boolean;
};

type LayerCustom = { x: number; y: number; dir: number };

const layerVariants: Variants = {
  enter: (c: LayerCustom) => ({ clipPath: `circle(0% at ${c.x}% ${c.y}%)` }),
  center: (c: LayerCustom) => ({ clipPath: `circle(150% at ${c.x}% ${c.y}%)` }),
  exit: (c: LayerCustom) => ({ x: c.dir * -140, scale: 0.92, filter: "brightness(0.7)" }),
};

function velocity(samples: Sample[]) {
  const last = samples[samples.length - 1];
  const first = samples.find((sample) => last.t - sample.t <= 100) ?? samples[0];
  const dt = Math.max(1, last.t - first.t) / 1000;
  return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
}

export function Story({ data, avatarSrc, onExit }: { data: Wrapped; avatarSrc: string | null; onExit: () => void }) {
  const slides = useMemo(() => buildSlides(data, Summary), [data]);
  const ins = useMemo(() => insights(data), [data]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [round, setRound] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const hold = useRef<{ timer: number | null; held: boolean }>({ timer: null, held: false });
  const [origin, setOrigin] = useState({ x: 100, y: 50 });
  const [direction, setDirection] = useState(1);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<Gesture | null>(null);
  const activeX = useRef<MotionValue<number> | null>(null);
  const [desktop] = useState(() => window.matchMedia("(min-width: 640px)").matches);
  const closeY = useMotionValue(0);
  const frameScale = useTransform(closeY, [0, 700], [1, 0.8]);
  const frameRadius = useTransform(closeY, [0, 90], [desktop ? 28 : 0, 28]);
  const backdropOpacity = useTransform(closeY, [0, 450], [1, 0]);
  const registerLayer = useCallback((x: MotionValue<number>) => {
    activeX.current = x;
  }, []);
  const slide = slides[index];
  const musicOn = useSyncExternalStore(
    (listener) => music.subscribe(listener),
    () => music.playing,
    () => false,
  );

  const go = useCallback(
    (delta: number, from?: { x: number; y: number }) => {
      const next = Math.min(slides.length - 1, Math.max(0, index + delta));
      if (next === index && delta > 0) return;
      setOrigin(from ?? (delta > 0 ? { x: 100, y: 55 } : { x: 0, y: 55 }));
      setDirection(delta > 0 ? 1 : -1);
      if (next !== index) music.whoosh();
      setIndex(next);
      setRound((r) => r + 1);
    },
    [slides.length, index],
  );

  useEffect(() => {
    if (music.enabled) music.start();
    return () => music.stop();
  }, []);

  useEffect(() => {
    music.setEnergy(slide.energy);
  }, [slide.energy]);

  useEffect(() => {
    elapsed.current = 0;
  }, [index, round]);

  useEffect(() => {
    if (!slide.duration || paused) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - last;
      last = now;
      const ratio = Math.min(1, elapsed.current / slide.duration!);
      if (barRef.current) barRef.current.style.transform = `scaleX(${ratio})`;
      if (ratio >= 1) {
        go(1);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [slide, paused, go, round]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
      else if (event.key === " ") {
        event.preventDefault();
        setPaused((p) => !p);
      } else if (event.key === "Escape") onExit();
    };
    const onVisibility = () => {
      if (document.hidden) setPaused(true);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [go, onExit]);

  function clearHold() {
    if (hold.current.timer) window.clearTimeout(hold.current.timer);
    hold.current.timer = null;
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    music.unlock();
    const target = event.target as HTMLElement;
    if (target.closest("button, a")) return;
    const rect = event.currentTarget.getBoundingClientRect();
    gesture.current = {
      startX: event.clientX,
      startY: event.clientY,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      axis: null,
      samples: [{ t: event.timeStamp, x: event.clientX, y: event.clientY }],
      noTap: Boolean(target.closest("[data-no-nav]")),
      wasPaused: paused,
    };
    hold.current.held = false;
    hold.current.timer = window.setTimeout(() => {
      hold.current.held = true;
      setPaused(true);
    }, HOLD_MS);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g) return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    g.samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
    if (g.samples.length > 8) g.samples.shift();

    if (!g.axis) {
      if (Math.hypot(dx, dy) < LOCK_PX) return;
      g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      setDragging(true);
      clearHold();
      if (!hold.current.held) setPaused(true);
      hold.current.held = false;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    if (g.axis === "x") {
      const pastEdge = (index === 0 && dx > 0) || (index === slides.length - 1 && dx < 0);
      activeX.current?.set(pastEdge ? dx * EDGE_RESISTANCE : dx);
    } else {
      closeY.set(dy > 0 ? dy : dy * EDGE_RESISTANCE);
    }
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    gesture.current = null;
    clearHold();
    if (!g) return;

    if (g.axis) {
      const { vx, vy } = velocity(g.samples);
      const dx = event.clientX - g.startX;
      const dy = event.clientY - g.startY;
      setPaused(g.wasPaused);
      setDragging(false);

      if (g.axis === "x") {
        const dir = dx < 0 ? 1 : -1;
        const canMove = dir === 1 ? index < slides.length - 1 : index > 0;
        const flung = Math.abs(vx) > SWIPE_VELOCITY && Math.sign(vx) === Math.sign(dx);
        if (canMove && (Math.abs(dx) > g.width * SWIPE_DISTANCE || flung)) {
          go(dir, { x: dir === 1 ? 100 : 0, y: ((event.clientY - g.top) / g.height) * 100 });
        } else if (activeX.current) {
          animate(activeX.current, 0, { ...SPRING, velocity: vx });
        }
        return;
      }

      if (dy > CLOSE_DISTANCE || vy > CLOSE_VELOCITY) {
        animate(closeY, window.innerHeight, { ...SPRING, damping: 60, velocity: vy, onComplete: onExit });
      } else {
        animate(closeY, 0, { ...SPRING, velocity: vy });
      }
      return;
    }

    if (hold.current.held) {
      hold.current.held = false;
      setPaused(false);
      return;
    }
    if (g.noTap) return;
    const x = event.clientX - g.left;
    const y = event.clientY - g.top;
    if (paused) setPaused(false);
    go(x < g.width / 3 ? -1 : 1, { x: (x / g.width) * 100, y: (y / g.height) * 100 });
  }

  function onPointerCancel() {
    const g = gesture.current;
    gesture.current = null;
    clearHold();
    hold.current.held = false;
    if (activeX.current) animate(activeX.current, 0, SPRING);
    animate(closeY, 0, SPRING);
    setPaused(g?.wasPaused ?? false);
    setDragging(false);
  }

  const { Component, theme } = slide;

  return (
    <div className="fixed inset-0 flex items-center justify-center gap-6 overscroll-none">
      <motion.div aria-hidden className="absolute inset-0 bg-[#09070e]" style={{ opacity: backdropOpacity }} />
      <NavButton direction={-1} disabled={index === 0} onClick={() => go(-1)} />

      <motion.div
        className="story-frame relative touch-none select-none overflow-hidden [-webkit-touch-callout:none]"
        style={{ backgroundColor: theme.bg, y: closeY, scale: frameScale, borderRadius: frameRadius }}
        animate={{ color: theme.fg }}
        initial={false}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onContextMenu={(event) => event.preventDefault()}
        role="region"
        aria-roledescription="story"
        aria-label={`${data.user.username}'s ${data.year} on GitLab, slide ${index + 1} of ${slides.length}`}
      >
        <div className="absolute inset-x-0 top-0 z-20 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex gap-1">
            {slides.map((s, i) => (
              <div
                key={s.key}
                className="h-[3px] flex-1 overflow-hidden rounded-full"
                style={{ background: "color-mix(in srgb, currentColor 28%, transparent)" }}
              >
                <div
                  ref={i === index ? barRef : undefined}
                  className="h-full w-full origin-left rounded-full"
                  style={{
                    background: "currentColor",
                    transform: `scaleX(${i < index || (i === index && !s.duration) ? 1 : 0})`,
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MergeGlyph color={theme.fg} size={16} />
              <span className="label">Merged · {data.year}</span>
            </div>
            <div className="-mr-1.5 flex items-center">
              <IconButton label={musicOn ? "Turn music off" : "Turn music on"} onClick={() => music.toggle()}>
                {musicOn ? <SpeakerWaveIcon className="size-5" aria-hidden /> : <SpeakerXIcon className="size-5" aria-hidden />}
              </IconButton>
              {slide.duration ? (
                <IconButton label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)}>
                  {paused ? <PlayIcon className="size-5" aria-hidden /> : <PauseIcon className="size-5" aria-hidden />}
                </IconButton>
              ) : (
                <IconButton
                  label="Replay"
                  onClick={() => {
                    setOrigin({ x: 50, y: 50 });
                    setIndex(0);
                    setRound((r) => r + 1);
                    setPaused(false);
                  }}
                >
                  <RotateCcwIcon className="size-5" aria-hidden />
                </IconButton>
              )}
              <IconButton label="Close" onClick={onExit}>
                <XIcon className="size-5" aria-hidden />
              </IconButton>
            </div>
          </div>
        </div>

        <AnimatePresence initial={false} custom={{ ...origin, dir: direction }}>
          <SlideLayer
            key={`${slide.key}-${round}`}
            custom={{ ...origin, dir: direction }}
            bg={theme.bg}
            fg={theme.fg}
            onActive={registerLayer}
          >
            <Component data={data} ins={ins} avatarSrc={avatarSrc} />
          </SlideLayer>
        </AnimatePresence>

        <AnimatePresence>
          {paused && !dragging && slide.duration ? (
            <motion.div
              className="label pointer-events-none absolute left-1/2 top-[3.6rem] z-20 -translate-x-1/2 rounded-full px-3 py-1.5"
              style={{ background: theme.fg, color: theme.bg }}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
            >
              Paused
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>

      <NavButton direction={1} disabled={index === slides.length - 1} onClick={() => go(1)} />
    </div>
  );
}

function SlideLayer({
  custom,
  bg,
  fg,
  onActive,
  children,
}: {
  custom: LayerCustom;
  bg: string;
  fg: string;
  onActive: (x: MotionValue<number>) => void;
  children: ReactNode;
}) {
  const x = useMotionValue(0);
  useEffect(() => onActive(x), [x, onActive]);
  return (
    <motion.div
      className="absolute inset-0"
      style={{ x, backgroundColor: bg, color: fg }}
      custom={custom}
      variants={layerVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{
        clipPath: { duration: 0.8, ease: [0.65, 0, 0.25, 1] },
        default: { duration: 0.8, ease: EASE_OUT },
      }}
    >
      {children}
    </motion.div>
  );
}

function NavButton({ direction, disabled, onClick }: { direction: 1 | -1; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === 1 ? "Next slide" : "Previous slide"}
      className="hidden h-11 w-11 place-items-center rounded-full border border-cream/20 text-cream/80 transition-[opacity,transform,background-color] hover:bg-cream/10 active:scale-95 disabled:opacity-25 md:grid"
    >
      {direction === 1 ? <ArrowRightIcon className="size-5" aria-hidden /> : <ArrowLeftIcon className="size-5" aria-hidden />}
    </button>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-11 w-11 place-items-center rounded-full transition-[background-color,transform] hover:bg-current/10 active:scale-90"
    >
      {children}
    </button>
  );
}
