"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo, type ReactNode } from "react";
import { EASE_OUT } from "./motion-bits";

export function Words({ text, delay = 0, className = "" }: { text: string; delay?: number; className?: string }) {
  const words = text.split(" ");
  return (
    <span className={className} aria-label={text}>
      {words.map((word, index) => (
        <span key={index} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: "105%", rotate: 4 }}
            animate={{ y: "0%", rotate: 0 }}
            transition={{ delay: delay + index * 0.055, duration: 0.7, ease: EASE_OUT }}
          >
            {word}
            {index < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export function Slam({ children, delay = 0.35, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={`origin-bottom-left ${className}`}
      initial={{ scale: 1.7, opacity: 0, filter: "blur(14px)" }}
      animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
      transition={{ type: "spring", bounce: 0.35, duration: 0.9, delay }}
    >
      {children}
    </motion.div>
  );
}

export function Marquee({ text, rows = 11, opacity = 0.08 }: { text: string; rows?: number; opacity?: number }) {
  const line = `${text} `.repeat(8);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ opacity }}>
      <motion.div
        className="absolute -left-1/2 top-[-25%] flex h-[150%] w-[200%] -rotate-12 flex-col justify-around"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2 }}
      >
        {Array.from({ length: rows }, (_, index) => (
          <div
            key={index}
            className="marquee-row whitespace-nowrap font-mono text-[2.6rem] font-bold uppercase leading-[1.25]"
            style={{
              animationDuration: `${26 + (index % 3) * 6}s`,
              animationDirection: index % 2 ? "reverse" : "normal",
            }}
          >
            {line}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

const CONFETTI_COLORS = ["#ff6a2b", "#ffd84d", "#6b4eff", "#ff4f7b", "#2fd8a0", "#fff4e6", "#cbb8ff"];

function makePieces(count: number, delay: number) {
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: count }, (_, i) => ({
    x: rand() * 100,
    drift: (rand() - 0.5) * 120,
    rise: 30 + rand() * 45,
    size: 6 + rand() * 9,
    rotate: (rand() - 0.5) * 900,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    shape: i % 3,
    duration: 2.4 + rand() * 1.6,
    delay: delay + rand() * 0.35,
  }));
}

export function Confetti({ count = 70, delay = 0.2 }: { count?: number; delay?: number }) {
  const reduced = useReducedMotion();
  const pieces = useMemo(() => makePieces(count, delay), [count, delay]);
  if (reduced) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {pieces.map((piece, index) => (
        <motion.div
          key={index}
          className="absolute"
          style={{
            left: `${piece.x}%`,
            top: "100%",
            width: piece.size,
            height: piece.shape === 1 ? piece.size * 0.45 : piece.size,
            background: piece.color,
            borderRadius: piece.shape === 2 ? "50%" : 2,
            clipPath: piece.shape === 0 ? "polygon(50% 0, 100% 100%, 0 100%)" : undefined,
          }}
          initial={{ y: 0, x: 0, rotate: 0, opacity: 1 }}
          animate={{
            y: [`0vh`, `-${piece.rise + 55}vh`, `-${piece.rise}vh`, "5vh"],
            x: [0, piece.drift * 0.6, piece.drift, piece.drift * 1.2],
            rotate: piece.rotate,
            opacity: [1, 1, 1, 0],
          }}
          transition={{ duration: piece.duration, delay: piece.delay, ease: ["easeOut", "easeIn", "easeIn"], times: [0, 0.35, 0.7, 1] }}
        />
      ))}
    </div>
  );
}
