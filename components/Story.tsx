"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { insights } from "@/lib/insights";
import { music } from "@/lib/music";
import type { Wrapped } from "@/lib/types";
import { EASE_OUT } from "./motion-bits";
import { buildSlides } from "./slides";
import { Summary } from "./Summary";

const HOLD_MS = 180;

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

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    music.unlock();
    if ((event.target as HTMLElement).closest("[data-no-nav], button, a")) return;
    hold.current.held = false;
    hold.current.timer = window.setTimeout(() => {
      hold.current.held = true;
      setPaused(true);
    }, HOLD_MS);
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("[data-no-nav], button, a")) return;
    if (hold.current.timer) window.clearTimeout(hold.current.timer);
    hold.current.timer = null;
    if (hold.current.held) {
      hold.current.held = false;
      setPaused(false);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (paused) setPaused(false);
    go(x < rect.width / 3 ? -1 : 1, { x: (x / rect.width) * 100, y: (y / rect.height) * 100 });
  }

  function onPointerCancel() {
    if (hold.current.timer) window.clearTimeout(hold.current.timer);
    hold.current = { timer: null, held: false };
    setPaused(false);
  }

  const { Component, theme } = slide;

  return (
    <div className="fixed inset-0 flex items-center justify-center gap-6 bg-[#09070e]">
      <NavButton direction={-1} disabled={index === 0} onClick={() => go(-1)} />

      <motion.div
        className="story-frame relative overflow-hidden select-none touch-manipulation"
        style={{ backgroundColor: theme.bg }}
        animate={{ color: theme.fg }}
        initial={false}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        onPointerDown={onPointerDown}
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
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mark color={theme.fg} />
              <span className="label">GitLab Wrapped</span>
            </div>
            <div className="flex items-center gap-1">
              <IconButton label={musicOn ? "Turn music off" : "Turn music on"} onClick={() => music.toggle()}>
                {[5, 10, 15, 20].map((x, i) => (
                  <rect
                    key={x}
                    x={x - 1.25}
                    y={musicOn ? 6 : 10.5}
                    width="2.5"
                    height={musicOn ? 12 : 3}
                    rx="1.25"
                    fill="currentColor"
                    className={musicOn ? "eq-bar" : undefined}
                    style={musicOn ? { animationDelay: `${i * -0.23}s`, transformBox: "fill-box" } : undefined}
                  />
                ))}
              </IconButton>
              {slide.duration ? (
                <IconButton label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)}>
                  {paused ? (
                    <path d="M7 5v14l12-7z" fill="currentColor" />
                  ) : (
                    <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
                  )}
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
                  <path d="M12 5a7 7 0 1 1-6.6 4.7M5 4v5h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </IconButton>
              )}
              <IconButton label="Close" onClick={onExit}>
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </IconButton>
            </div>
          </div>
        </div>

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={`${slide.key}-${round}`}
            className="absolute inset-0"
            style={{ backgroundColor: theme.bg, color: theme.fg }}
            initial={{ clipPath: `circle(0% at ${origin.x}% ${origin.y}%)` }}
            animate={{ clipPath: `circle(150% at ${origin.x}% ${origin.y}%)` }}
            exit={{ scale: 0.92, filter: "brightness(0.7)", transition: { duration: 0.8, ease: EASE_OUT } }}
            transition={{ duration: 0.8, ease: [0.65, 0, 0.25, 1] }}
          >
            <Component data={data} ins={ins} avatarSrc={avatarSrc} />
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {paused && slide.duration ? (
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

function NavButton({ direction, disabled, onClick }: { direction: 1 | -1; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === 1 ? "Next slide" : "Previous slide"}
      className="hidden h-11 w-11 place-items-center rounded-full border border-cream/20 text-cream/80 transition-[opacity,transform,background-color] hover:bg-cream/10 active:scale-95 disabled:opacity-25 md:grid"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
        <path
          d={direction === 1 ? "M5 12h14m-6-6 6 6-6 6" : "M19 12H5m6-6-6 6 6 6"}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded-full transition-[background-color,transform] hover:bg-current/10 active:scale-90"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
        {children}
      </svg>
    </button>
  );
}

export function Mark({ color, size = 16 }: { color: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <path d="M3 4h7l2 6 2-6h7l-9 16z" fill={color} />
    </svg>
  );
}
