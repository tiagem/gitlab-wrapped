"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { loadWrapped, readPersonal, readTeamCode, savePersonal, saveTeamCode, TeamCodeError, type Personal } from "@/lib/client";
import { music } from "@/lib/music";
import type { Progress, Wrapped } from "@/lib/types";
import { EASE_OUT, Item, Stagger } from "./motion-bits";
import { MergeGlyph } from "./MergeGlyph";
import { Story } from "./Story";

type Load =
  | { state: "idle" }
  | { state: "loading"; progress: Progress }
  | { state: "error"; message: string }
  | { state: "ready"; data: Wrapped };

function defaultYear() {
  const now = new Date();
  return now.getMonth() === 0 && now.getDate() < 15 ? now.getFullYear() - 1 : now.getFullYear();
}

export function Home({ teamHost, codeRequired }: { teamHost: string | null; codeRequired: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const username = (params.get("u") ?? "").trim().replace(/^@/, "");
  const year = Number(params.get("year")) || defaultYear();
  const [personal, setPersonal] = useState<Personal | null>(null);
  const [load, setLoad] = useState<Load>({ state: "idle" });
  const [attempt, setAttempt] = useState(0);
  const [needsCode, setNeedsCode] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPersonal(readPersonal());
  }, []);

  useEffect(() => {
    if (!username) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoad({ state: "idle" });
      return;
    }
    const isDemo = username.toLowerCase() === "demo";
    const stored = readPersonal();
    const teamCode = readTeamCode();
    if (!teamHost && !isDemo && !stored) {
      setLoad({ state: "idle" });
      return;
    }
    if (teamHost && codeRequired && !isDemo && !teamCode) {
      setNeedsCode(true);
      setLoad({ state: "idle" });
      return;
    }
    const controller = new AbortController();
    setLoad({ state: "loading", progress: { step: "Finding you on GitLab", ratio: 0 } });
    loadWrapped({
      username,
      year,
      teamMode: Boolean(teamHost),
      personal: stored,
      teamCode,
      signal: controller.signal,
      onProgress: (progress) => {
        if (!controller.signal.aborted) setLoad({ state: "loading", progress });
      },
    })
      .then((data) => {
        if (!controller.signal.aborted) setLoad({ state: "ready", data });
      })
      .catch((error: Error) => {
        if (error.name === "AbortError") return;
        if (error instanceof TeamCodeError) {
          saveTeamCode(null);
          setNeedsCode(true);
        }
        setLoad({ state: "error", message: error.message });
      });
    return () => controller.abort();
  }, [username, year, teamHost, codeRequired, attempt]);

  const exit = () => router.push("/");

  if (load.state === "ready") {
    const raw = load.data.user.avatarUrl;
    const avatarSrc = raw ? (teamHost ? `/api/avatar?src=${encodeURIComponent(raw)}` : raw) : null;
    return <Story data={load.data} avatarSrc={avatarSrc} onExit={exit} />;
  }

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <Backdrop />
      <AnimatePresence mode="wait" initial={false}>
        {load.state === "loading" ? (
          <Loading key="loading" username={username} year={year} progress={load.progress} />
        ) : (
          <Landing
            key="landing"
            teamHost={teamHost}
            year={year}
            initialUsername={username}
            personal={personal}
            error={load.state === "error" ? load.message : null}
            needsCode={needsCode}
            onSubmit={(name, nextPersonal, code) => {
              music.unlock();
              if (code) {
                saveTeamCode(code);
                setNeedsCode(false);
              }
              if (nextPersonal !== undefined) {
                savePersonal(nextPersonal);
                setPersonal(nextPersonal);
              }
              setAttempt((a) => a + 1);
              router.push(`/?u=${encodeURIComponent(name)}${params.get("year") ? `&year=${year}` : ""}`);
            }}
            onForget={() => {
              savePersonal(null);
              setPersonal(null);
            }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

function Landing({
  teamHost,
  year,
  initialUsername,
  personal,
  error,
  needsCode,
  onSubmit,
  onForget,
}: {
  teamHost: string | null;
  year: number;
  initialUsername: string;
  personal: Personal | null;
  error: string | null;
  needsCode: boolean;
  onSubmit: (username: string, personal?: Personal | null, code?: string) => void;
  onForget: () => void;
}) {
  const [name, setName] = useState(initialUsername);
  const [baseUrl, setBaseUrl] = useState("gitlab.com");
  const [token, setToken] = useState("");
  const [code, setCode] = useState("");
  const needsPersonal = !teamHost && !personal;
  const [editing, setEditing] = useState(false);
  const showPersonalFields = !teamHost && (needsPersonal || editing);

  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = name.trim().replace(/^@/, "");
    if (!clean) return;
    if (needsCode && clean.toLowerCase() !== "demo") {
      if (!code.trim()) return;
      onSubmit(clean, undefined, code.trim());
    } else if (showPersonalFields && clean.toLowerCase() !== "demo") {
      if (!baseUrl.trim() || !token.trim()) return;
      onSubmit(clean, { baseUrl: baseUrl.trim(), token: token.trim() });
    } else {
      onSubmit(clean);
    }
  }

  return (
    <motion.div
      className="relative mx-auto flex min-h-dvh max-w-6xl flex-col px-5 pb-8 pt-6 sm:px-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
    >
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MergeGlyph color="#ff6a2b" size={20} />
          <span className="text-lg font-extrabold tracking-[-0.03em]">Merged.</span>
        </div>
        <span className="label opacity-60">{teamHost ?? "Your GitLab"}</span>
      </header>

      <div className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[1.1fr_0.9fr]">
        <Stagger>
          <Item className="label text-tangerine">A year in review for GitLab</Item>
          <Item className="mt-4 text-[clamp(3rem,9vw,6.4rem)] font-extrabold leading-[0.92] tracking-[-0.035em]">
            Your {year},
            <br />
            <span className="text-tangerine">merged.</span>
          </Item>
          <Item className="mt-6 max-w-md text-pretty text-lg text-cream/70">
            Every push, review and late-night merge request from {year}, played back in a dozen slides with its own soundtrack. At the end you get a receipt to post in the team chat.
          </Item>

          <Item>
            <form onSubmit={submit} className="mt-8 max-w-md space-y-3">
              <label className="flex h-14 items-center rounded-full bg-cream/[0.07] pl-5 pr-1.5 ring-1 ring-cream/15 transition-shadow focus-within:ring-2 focus-within:ring-tangerine">
                <span className="text-lg text-cream/50">@</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="username"
                  aria-label="GitLab username"
                  className="h-full min-w-0 flex-1 bg-transparent pl-1 text-lg outline-none placeholder:text-cream/30"
                />
                <button
                  type="submit"
                  className="h-11 shrink-0 rounded-full bg-tangerine px-5 font-bold text-ink transition-transform active:scale-[0.97]"
                >
                  Play my year
                </button>
              </label>

              <AnimatePresence initial={false}>
                {needsCode ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-3 rounded-3xl bg-cream/[0.05] p-4 ring-1 ring-cream/10">
                      <Field label="Team code" value={code} onChange={setCode} placeholder="Ask in the team chat" secret />
                      <p className="text-sm text-cream/55">Only needed once on this browser.</p>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <AnimatePresence initial={false}>
                {showPersonalFields ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-3 rounded-3xl bg-cream/[0.05] p-4 ring-1 ring-cream/10">
                      <Field label="GitLab URL" value={baseUrl} onChange={setBaseUrl} placeholder="gitlab.yourcompany.com" />
                      <Field label="Personal access token (read_api)" value={token} onChange={setToken} placeholder="glpat-…" secret />
                      <p className="text-sm text-cream/55">
                        Your browser talks to GitLab directly. The token stays in this browser and never touches our server.
                      </p>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              {!teamHost && personal && !editing ? (
                <p className="text-sm text-cream/55">
                  Using your token for {safeHost(personal.baseUrl)}.{" "}
                  <button type="button" className="underline underline-offset-2 hover:text-cream" onClick={() => setEditing(true)}>
                    Change
                  </button>{" "}
                  ·{" "}
                  <button
                    type="button"
                    className="underline underline-offset-2 hover:text-cream"
                    onClick={onForget}
                  >
                    Forget it
                  </button>
                </p>
              ) : null}

              {error ? (
                <p role="alert" className="rounded-2xl bg-pink/15 px-4 py-3 text-sm text-pink">
                  {error}
                </p>
              ) : null}
            </form>
          </Item>

          <Item className="mt-6">
            <button type="button" onClick={() => onSubmit("demo")} className="label text-cream/60 transition-colors hover:text-cream">
              No GitLab handy? Play the sample story
            </button>
            <p className="label mt-3 text-cream/35 pointer-fine:hidden">Tap or swipe · hold to pause · swipe down to close</p>
            <p className="label mt-3 hidden text-cream/35 pointer-fine:block">Click or arrow keys · space to pause · esc to close</p>
          </Item>
        </Stagger>

        <Preview />
      </div>

      <footer className="label flex flex-col gap-3 border-t border-cream/10 pt-5 leading-relaxed text-cream/45 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <span>Data comes straight from the GitLab API. Nothing is stored.</span>
        <a
          href="https://github.com/tiagem/gitlab-wrapped"
          target="_blank"
          rel="noreferrer"
          className="w-fit text-cream/75 underline underline-offset-4 transition-colors hover:text-cream"
        >
          The code is public on GitHub ↗
        </a>
      </footer>
    </motion.div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  secret,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  secret?: boolean;
}) {
  return (
    <label className="block">
      <span className="label text-cream/60">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type={secret ? "password" : "text"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="mt-1.5 h-12 w-full rounded-xl bg-ink/60 px-3.5 text-base outline-none ring-1 ring-cream/15 placeholder:text-cream/25 focus:ring-2 focus:ring-tangerine"
      />
    </label>
  );
}

function safeHost(url: string) {
  try {
    return new URL(/^https?:\/\//.test(url) ? url : `https://${url}`).host;
  } catch {
    return url;
  }
}

function Preview() {
  const cards = [
    { bg: "#6b4eff", fg: "#fff4e6", kicker: "Longest streak", big: "23", small: "days in a row", rotate: -9, x: -70, y: 30 },
    { bg: "#ffd84d", fg: "#110d1a", kicker: "Merge requests", big: "86", small: "opened, 79 merged", rotate: 7, x: 80, y: 10 },
    { bg: "#ff6a2b", fg: "#110d1a", kicker: "The big number", big: "1,482", small: "contributions", rotate: -2, x: 0, y: 0 },
  ];
  return (
    <div aria-hidden className="relative hidden h-[520px] lg:block">
      {cards.map((card, index) => (
        <motion.div
          key={card.kicker}
          className="absolute left-1/2 top-1/2 flex h-[420px] w-[236px] flex-col rounded-[26px] p-5 shadow-2xl"
          style={{ background: card.bg, color: card.fg, marginLeft: -118, marginTop: -210 }}
          initial={{ opacity: 0, y: 60, rotate: 0, x: 0 }}
          animate={{ opacity: 1, y: card.y, rotate: card.rotate, x: card.x }}
          transition={{ type: "spring", bounce: 0.3, duration: 1.1, delay: 0.3 + index * 0.12 }}
        >
          <div className="flex gap-1">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-[3px] flex-1 rounded-full" style={{ background: card.fg, opacity: i < 2 ? 1 : 0.25 }} />
            ))}
          </div>
          <div className="label mt-8 opacity-70">{card.kicker}</div>
          <div className="mt-auto text-[4.2rem] font-extrabold leading-none tracking-[-0.04em]">{card.big}</div>
          <div className="mt-2 font-semibold">{card.small}</div>
        </motion.div>
      ))}
    </div>
  );
}

function Loading({ username, year, progress }: { username: string; year: number; progress: Progress }) {
  const percent = Math.round(progress.ratio * 100);
  return (
    <motion.div
      className="relative flex min-h-dvh flex-col items-center justify-center px-6 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      role="status"
      aria-live="polite"
    >
      <div className="label text-cream/60">
        @{username} · {year}
      </div>
      <div className="mt-4 text-[clamp(5rem,20vw,9rem)] font-extrabold leading-none tracking-[-0.05em] tabular">
        {percent}
        <span className="text-tangerine">%</span>
      </div>
      <div className="mt-6 h-1.5 w-64 overflow-hidden rounded-full bg-cream/10">
        <motion.div
          className="h-full origin-left rounded-full bg-tangerine"
          animate={{ scaleX: Math.max(0.03, progress.ratio) }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
        />
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={progress.step}
          className="mt-5 text-lg text-cream/80"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25 }}
        >
          {progress.step}…
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-violet/25 blur-[120px]" />
      <div className="absolute -bottom-48 -right-32 h-[560px] w-[560px] rounded-full bg-tangerine/20 blur-[120px]" />
    </div>
  );
}
