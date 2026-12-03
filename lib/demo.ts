import type { Wrapped } from "./types";

function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export function demoWrapped(year: number, username = "demo"): Wrapped {
  const rand = random(username.split("").reduce((sum, c) => sum + c.charCodeAt(0), 7) * 97);
  const days: Record<string, number> = {};
  const months = Array<number>(12).fill(0);
  const commitMonths = Array<number>(12).fill(0);
  const weekdays = Array<number>(7).fill(0);
  const hours = [0, 0, 0, 0, 0, 0, 0, 1, 4, 18, 31, 36, 14, 12, 29, 33, 27, 19, 9, 6, 8, 11, 7, 3];
  const start = Date.UTC(year, 0, 1);
  let contributions = 0;
  const last = Math.min(Date.UTC(year, 11, 31), Date.now());
  for (let t = start; t <= last; t += 86_400_000) {
    const date = new Date(t);
    const weekday = (date.getUTCDay() + 6) % 7;
    const month = date.getUTCMonth();
    const busy = weekday < 5 ? 0.82 : 0.12;
    const season = month === 10 ? 1.9 : month === 7 ? 0.35 : 1;
    if (rand() > busy) continue;
    const count = Math.max(1, Math.round(rand() * 9 * season));
    days[date.toISOString().slice(0, 10)] = count;
    months[month] += count;
    commitMonths[month] += Math.round(count * 0.6);
    weekdays[weekday] += count;
    contributions += count;
  }
  const sorted = Object.keys(days).sort();
  let best = { length: 0, start: null as string | null, end: null as string | null };
  let runStart = sorted[0] ?? null;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    const contiguous = i > 0 && Date.parse(sorted[i]) - Date.parse(sorted[i - 1]) === 86_400_000;
    run = contiguous ? run + 1 : 1;
    if (!contiguous) runStart = sorted[i];
    if (run > best.length) best = { length: run, start: runStart, end: sorted[i] };
  }
  const busiestDate = sorted.reduce((a, b) => (days[b] > (days[a] ?? 0) ? b : a), sorted[0]);
  const commits = commitMonths.reduce((a, b) => a + b, 0);

  return {
    year,
    host: "gitlab.example.com",
    timeZone: "Europe/Lisbon",
    generatedAt: new Date().toISOString(),
    user: {
      id: 1,
      username,
      name: username === "demo" ? "Demo Developer" : username,
      avatarUrl: null,
      webUrl: "#",
    },
    totals: {
      contributions,
      commits,
      pushes: Math.round(commits / 2.4),
      branchesCreated: 74,
      mrsOpened: 86,
      mrsMerged: 79,
      mrsApproved: 112,
      comments: 341,
      issuesOpened: 23,
      issuesClosed: 41,
      projects: 14,
    },
    days,
    activeDays: sorted.length,
    longestStreak: best,
    busiestDay: { date: busiestDate ?? null, count: busiestDate ? days[busiestDate] : 0 },
    months,
    commitMonths,
    weekdays,
    hours,
    lateNightShare: 0.09,
    weekendShare: 0.04,
    projects: [
      { id: 1, name: "checkout-api", path: "shop/checkout-api", webUrl: null, contributions: 412, commits: 288 },
      { id: 2, name: "design-system", path: "frontend/design-system", webUrl: null, contributions: 236, commits: 140 },
      { id: 3, name: "infra", path: "platform/infra", webUrl: null, contributions: 151, commits: 97 },
      { id: 4, name: "mobile-app", path: "apps/mobile-app", webUrl: null, contributions: 88, commits: 51 },
      { id: 5, name: "handbook", path: "company/handbook", webUrl: null, contributions: 37, commits: 12 },
    ],
    languages: [
      { name: "TypeScript", share: 0.52 },
      { name: "PHP", share: 0.19 },
      { name: "SCSS", share: 0.12 },
      { name: "Shell", share: 0.1 },
      { name: "Dockerfile", share: 0.07 },
    ],
    commitTypes: [
      { type: "fix", count: 148 },
      { type: "feat", count: 121 },
      { type: "chore", count: 66 },
      { type: "refactor", count: 38 },
      { type: "other", count: 31 },
      { type: "docs", count: 12 },
    ],
    favoriteWord: { word: "checkout", count: 57 },
    mergeTime: { medianHours: 5.6, fastestMinutes: 3.2, sample: 79 },
    reviewedMrs: 104,
    code: {
      additions: 48213,
      deletions: 31907,
      commits: 588,
      biggest: { title: "feat: move checkout to the new payment provider", additions: 2412, deletions: 1870, project: "checkout-api" },
    },
    truncated: false,
  };
}
