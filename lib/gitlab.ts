import type { CommitTypeStat, LanguageStat, ProjectStat, Progress, Wrapped, WrappedUser } from "./types";

export class WrappedError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

type Options = {
  baseUrl: string;
  token?: string | null;
  username: string;
  year: number;
  timeZone: string;
  onProgress?: (progress: Progress) => void;
  signal?: AbortSignal;
};

type GitLabEvent = {
  action_name: string;
  target_type: string | null;
  created_at: string;
  project_id: number | null;
  push_data?: {
    commit_count: number;
    action: string;
    ref_type: string;
    commit_title: string | null;
  } | null;
};

type GitLabMergeRequest = {
  created_at: string;
  merged_at: string | null;
};

const PER_PAGE = 100;
const MAX_EVENT_PAGES = 150;
const PAGE_BATCH = 4;
const CODE_BUDGET_MS = 12_000;
const IGNORED_ACTIONS = new Set(["joined", "left", "deleted", "destroyed", "expired"]);
const COMMIT_TYPES = ["feat", "fix", "chore", "refactor", "docs", "style", "test", "perf", "ci", "build", "revert"];
const STOP_WORDS = new Set(
  "the and for with from into that this then than when what are was were has have had not but all any can its it's our your you add adds added update updates updated use using via of to in on at by is be as an or a fix feat chore refactor docs style test perf ci build revert wip merge branch main master remote tracking".split(
    " ",
  ),
);

export function normalizeBaseUrl(raw: string): string {
  let url = raw.trim();
  if (!url) throw new WrappedError("Missing GitLab URL.", 400);
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  return url.replace(/\/+$/, "").replace(/\/api\/v4$/, "");
}

export function isValidUsername(username: string): boolean {
  return /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,254}$/.test(username);
}

export async function buildWrapped(options: Options): Promise<Wrapped> {
  const baseUrl = normalizeBaseUrl(options.baseUrl);
  const { year, timeZone, onProgress, signal } = options;
  const username = options.username.trim().replace(/^@/, "");
  if (!isValidUsername(username)) throw new WrappedError("That doesn't look like a GitLab username.", 400);

  const api = createClient(baseUrl, options.token ?? null, signal);
  const report = (step: string, ratio: number) => onProgress?.({ step, ratio: Math.min(1, Math.max(0, ratio)) });

  report("Finding you on GitLab", 0.02);
  const users = await api.get<Array<Record<string, unknown>>>(`/users?username=${encodeURIComponent(username)}`);
  const found = users.data[0];
  if (!found) throw new WrappedError(`No GitLab user called @${username}.`, 404);
  const user: WrappedUser = {
    id: Number(found.id),
    username: String(found.username),
    name: String(found.name ?? found.username),
    avatarUrl: typeof found.avatar_url === "string" ? found.avatar_url : null,
    webUrl: typeof found.web_url === "string" ? found.web_url : `${baseUrl}/${username}`,
  };

  report("Replaying your pushes", 0.08);
  const { events, truncated } = await fetchEvents(api, user.id, year, (pages) =>
    report("Replaying your pushes", 0.08 + Math.min(0.55, pages * 0.025)),
  );

  const parts = createLocalizer(timeZone);
  const yearEvents = events
    .filter((event) => !IGNORED_ACTIONS.has(event.action_name))
    .map((event) => ({ event, local: parts(event.created_at) }))
    .filter(({ local }) => local.year === year);

  report("Counting merge requests", 0.66);
  const [mergeTime, reviewedMrs] = await Promise.all([
    fetchMergeTime(api, user.id, year).catch(() => null),
    fetchReviewedCount(api, user.id, year).catch(() => null),
  ]);

  const totals = {
    contributions: 0,
    commits: 0,
    pushes: 0,
    branchesCreated: 0,
    mrsOpened: 0,
    mrsMerged: 0,
    mrsApproved: 0,
    comments: 0,
    issuesOpened: 0,
    issuesClosed: 0,
    projects: 0,
  };
  const days: Record<string, number> = {};
  const months = Array<number>(12).fill(0);
  const commitMonths = Array<number>(12).fill(0);
  const weekdays = Array<number>(7).fill(0);
  const hours = Array<number>(24).fill(0);
  const projectMap = new Map<number, { contributions: number; commits: number }>();
  const typeCounts = new Map<string, number>();
  const wordCounts = new Map<string, number>();
  let lateNight = 0;
  let weekend = 0;

  for (const { event, local } of yearEvents) {
    totals.contributions += 1;
    days[local.date] = (days[local.date] ?? 0) + 1;
    months[local.month] += 1;
    weekdays[local.weekday] += 1;
    hours[local.hour] += 1;
    if (local.hour >= 22 || local.hour < 5) lateNight += 1;
    if (local.weekday >= 5) weekend += 1;

    let commits = 0;
    const action = event.action_name;
    const target = event.target_type ?? "";
    const push = event.push_data;

    if (push && action.startsWith("pushed")) {
      if (push.ref_type === "branch" && push.action !== "removed") {
        commits = Math.max(0, push.commit_count ?? 0);
        totals.commits += commits;
        totals.pushes += 1;
        commitMonths[local.month] += commits;
        if (push.action === "created") totals.branchesCreated += 1;
        tallyCommitTitle(push.commit_title, typeCounts, wordCounts);
      }
    } else if (target === "MergeRequest") {
      if (action === "opened") totals.mrsOpened += 1;
      else if (action === "accepted" || action === "merged") totals.mrsMerged += 1;
      else if (action === "approved") totals.mrsApproved += 1;
    } else if (target === "Issue") {
      if (action === "opened") totals.issuesOpened += 1;
      else if (action === "closed") totals.issuesClosed += 1;
    } else if (action === "commented on" || target.endsWith("Note")) {
      totals.comments += 1;
    }

    if (event.project_id) {
      const entry = projectMap.get(event.project_id) ?? { contributions: 0, commits: 0 };
      entry.contributions += 1;
      entry.commits += commits;
      projectMap.set(event.project_id, entry);
    }
  }
  totals.projects = projectMap.size;

  report("Looking at your projects", 0.74);
  const ranked = [...projectMap.entries()]
    .sort((a, b) => b[1].contributions - a[1].contributions)
    .slice(0, 8);
  const projectDetails = await mapLimit(ranked, 4, async ([id, stat]) => {
    const [details, languages] = await Promise.all([
      api.get<Record<string, unknown>>(`/projects/${id}`).then((r) => r.data).catch(() => null),
      api.get<Record<string, number>>(`/projects/${id}/languages`).then((r) => r.data).catch(() => null),
    ]);
    return { id, stat, details, languages };
  });

  report("Counting lines of code", 0.82);
  const code = await fetchCodeStats(
    api,
    projectDetails.filter(({ stat }) => stat.commits > 0).slice(0, 6).map(({ id, details }) => ({ id, name: String(details?.name ?? `#${id}`) })),
    user,
    year,
  ).catch(() => null);

  report("Reading your languages", 0.94);
  const projects: ProjectStat[] = projectDetails.slice(0, 5).map(({ id, stat, details }) => ({
    id,
    name: String(details?.name ?? `Project #${id}`),
    path: String(details?.path_with_namespace ?? details?.name ?? `#${id}`),
    webUrl: typeof details?.web_url === "string" ? details.web_url : null,
    contributions: stat.contributions,
    commits: stat.commits,
  }));

  const languageWeights = new Map<string, number>();
  for (const { stat, languages } of projectDetails) {
    if (!languages) continue;
    const weight = stat.commits || stat.contributions;
    for (const [name, pct] of Object.entries(languages)) {
      languageWeights.set(name, (languageWeights.get(name) ?? 0) + (weight * pct) / 100);
    }
  }
  const languageTotal = [...languageWeights.values()].reduce((a, b) => a + b, 0);
  const languages: LanguageStat[] = [...languageWeights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, weight]) => ({ name, share: languageTotal ? weight / languageTotal : 0 }));

  const commitTypes: CommitTypeStat[] = [...typeCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => ({ type, count }));
  const topWord = [...wordCounts.entries()].sort((a, b) => b[1] - a[1])[0];

  const sortedDays = Object.keys(days).sort();
  const busiest = sortedDays.reduce<{ date: string | null; count: number }>(
    (best, date) => (days[date] > best.count ? { date, count: days[date] } : best),
    { date: null, count: 0 },
  );

  report("Wrapping it up", 1);

  return {
    year,
    host: new URL(baseUrl).host,
    timeZone,
    generatedAt: new Date().toISOString(),
    user,
    totals,
    days,
    activeDays: sortedDays.length,
    longestStreak: longestStreak(sortedDays),
    busiestDay: busiest,
    months,
    commitMonths,
    weekdays,
    hours,
    lateNightShare: totals.contributions ? lateNight / totals.contributions : 0,
    weekendShare: totals.contributions ? weekend / totals.contributions : 0,
    projects,
    languages,
    commitTypes,
    favoriteWord: topWord && topWord[1] >= 3 ? { word: topWord[0], count: topWord[1] } : null,
    mergeTime,
    reviewedMrs,
    code,
    truncated,
  };
}

function createClient(baseUrl: string, token: string | null, signal?: AbortSignal) {
  return {
    async get<T>(path: string): Promise<{ data: T; headers: Headers }> {
      let response: Response;
      try {
        response = await fetch(`${baseUrl}/api/v4${path}`, {
          headers: token ? { "PRIVATE-TOKEN": token } : {},
          signal,
          cache: "no-store",
        });
      } catch (error) {
        if ((error as Error).name === "AbortError") throw error;
        throw new WrappedError(`Couldn't reach ${new URL(baseUrl).host}. Are you on the VPN?`, 502);
      }
      if (response.status === 401) throw new WrappedError("GitLab rejected the access token.", 401);
      if (response.status === 403) throw new WrappedError("The access token can't read this.", 403);
      if (response.status === 429) throw new WrappedError("GitLab is rate limiting us. Try again in a minute.", 429);
      if (!response.ok) throw new WrappedError(`GitLab answered ${response.status} for ${path.split("?")[0]}.`, response.status);
      return { data: (await response.json()) as T, headers: response.headers };
    },
  };
}

type Client = ReturnType<typeof createClient>;

async function fetchEvents(api: Client, userId: number, year: number, onPage: (pages: number) => void) {
  const after = `${year - 1}-12-30`;
  const before = `${year + 1}-01-02`;
  const events: GitLabEvent[] = [];
  let page = 1;
  let done = false;
  while (!done && page <= MAX_EVENT_PAGES) {
    const batch = Array.from({ length: PAGE_BATCH }, (_, i) => page + i).filter((p) => p <= MAX_EVENT_PAGES);
    const results = await Promise.all(
      batch.map((p) =>
        api
          .get<GitLabEvent[]>(
            `/users/${userId}/events?after=${after}&before=${before}&per_page=${PER_PAGE}&page=${p}`,
          )
          .then((r) => r.data),
      ),
    );
    for (const result of results) {
      events.push(...result);
      if (result.length < PER_PAGE) {
        done = true;
        break;
      }
    }
    page += batch.length;
    onPage(page - 1);
  }
  return { events, truncated: !done };
}

async function fetchMergeTime(api: Client, userId: number, year: number) {
  const durations: number[] = [];
  for (let page = 1; page <= 5; page++) {
    const { data } = await api.get<GitLabMergeRequest[]>(
      `/merge_requests?scope=all&state=merged&author_id=${userId}&created_after=${year}-01-01T00:00:00Z&created_before=${year + 1}-01-01T00:00:00Z&per_page=${PER_PAGE}&page=${page}`,
    );
    for (const mr of data) {
      if (!mr.merged_at) continue;
      const ms = new Date(mr.merged_at).getTime() - new Date(mr.created_at).getTime();
      if (ms > 0) durations.push(ms);
    }
    if (data.length < PER_PAGE) break;
  }
  if (durations.length === 0) return null;
  durations.sort((a, b) => a - b);
  const middle = Math.floor(durations.length / 2);
  const median = durations.length % 2 ? durations[middle] : (durations[middle - 1] + durations[middle]) / 2;
  return {
    medianHours: median / 3_600_000,
    fastestMinutes: durations[0] / 60_000,
    sample: durations.length,
  };
}

async function fetchReviewedCount(api: Client, userId: number, year: number) {
  const { data, headers } = await api.get<unknown[]>(
    `/merge_requests?scope=all&reviewer_id=${userId}&created_after=${year}-01-01T00:00:00Z&created_before=${year + 1}-01-01T00:00:00Z&per_page=1`,
  );
  const total = headers.get("x-total");
  if (total) return Number(total);
  return data.length ? null : 0;
}

type GitLabCommit = {
  id: string;
  title: string;
  author_name: string;
  author_email: string;
  parent_ids: string[];
  stats?: { additions: number; deletions: number };
};

async function fetchCodeStats(api: Client, projects: { id: number; name: string }[], user: WrappedUser, year: number) {
  if (projects.length === 0) return null;
  let identities = [user.name];
  let emails: Set<string> | null = null;
  const me = await api.get<{ id: number }>("/user").then((r) => r.data).catch(() => null);
  if (me?.id === user.id) {
    const list = await api.get<{ email: string }[]>("/user/emails").then((r) => r.data).catch(() => []);
    const self = await api.get<{ email?: string; commit_email?: string }>("/user").then((r) => r.data).catch(() => null);
    emails = new Set(
      [...list.map((e) => e.email), self?.email, self?.commit_email].filter(Boolean).map((e) => String(e).toLowerCase()),
    );
    if (emails.size) identities = [...emails];
  }

  const seen = new Set<string>();
  let additions = 0;
  let deletions = 0;
  let commits = 0;
  let biggest: { title: string; additions: number; deletions: number; project: string } | null = null;
  const since = `${year}-01-01T00:00:00Z`;
  const until = `${year + 1}-01-01T00:00:00Z`;

  const deadline = Date.now() + CODE_BUDGET_MS;
  const jobs = projects.flatMap((project) => identities.map((identity) => ({ project, identity })));
  await mapLimit(jobs, 6, async ({ project, identity }) => {
    for (let page = 1; page <= 5 && Date.now() < deadline; page++) {
      const { data } = await api.get<GitLabCommit[]>(
        `/projects/${project.id}/repository/commits?with_stats=true&author=${encodeURIComponent(identity)}&since=${since}&until=${until}&per_page=${PER_PAGE}&page=${page}`,
      );
      for (const commit of data) {
        if (seen.has(commit.id) || commit.parent_ids.length > 1 || !commit.stats) continue;
        const matches = emails
          ? emails.has(commit.author_email.toLowerCase()) || commit.author_name === user.name
          : commit.author_name.toLowerCase() === user.name.toLowerCase();
        if (!matches) continue;
        seen.add(commit.id);
        commits += 1;
        additions += commit.stats.additions;
        deletions += commit.stats.deletions;
        const size = commit.stats.additions + commit.stats.deletions;
        if (!biggest || size > biggest.additions + biggest.deletions) {
          biggest = { title: commit.title, additions: commit.stats.additions, deletions: commit.stats.deletions, project: project.name };
        }
      }
      if (data.length < PER_PAGE) break;
    }
  });
  return commits ? { additions, deletions, commits, biggest } : null;
}

function tallyCommitTitle(title: string | null | undefined, types: Map<string, number>, words: Map<string, number>) {
  if (!title || /^merge\b/i.test(title)) return;
  const match = /^(\w+)(?:\([^)]*\))?!?:/.exec(title.trim());
  const type = match && COMMIT_TYPES.includes(match[1].toLowerCase()) ? match[1].toLowerCase() : "other";
  types.set(type, (types.get(type) ?? 0) + 1);
  for (const raw of title.toLowerCase().split(/[^a-z0-9à-ÿ'-]+/)) {
    const word = raw.replace(/^['-]+|['-]+$/g, "");
    if (word.length < 3 || STOP_WORDS.has(word) || /^\d+$/.test(word)) continue;
    words.set(word, (words.get(word) ?? 0) + 1);
  }
}

function longestStreak(sortedDays: string[]) {
  let best = { length: 0, start: null as string | null, end: null as string | null };
  let runStart: string | null = null;
  let runLength = 0;
  let previous: number | null = null;
  for (const date of sortedDays) {
    const time = Date.parse(`${date}T00:00:00Z`);
    if (previous !== null && time - previous === 86_400_000) {
      runLength += 1;
    } else {
      runStart = date;
      runLength = 1;
    }
    if (runLength > best.length) best = { length: runLength, start: runStart, end: date };
    previous = time;
  }
  return best;
}

function createLocalizer(timeZone: string) {
  let format: Intl.DateTimeFormat;
  try {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
      weekday: "short",
    });
  } catch {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
      weekday: "short",
    });
  }
  const weekdayIndex: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  return (iso: string) => {
    const parts: Record<string, string> = {};
    for (const part of format.formatToParts(new Date(iso))) parts[part.type] = part.value;
    return {
      year: Number(parts.year),
      month: Number(parts.month) - 1,
      date: `${parts.year}-${parts.month}-${parts.day}`,
      hour: Number(parts.hour) % 24,
      weekday: weekdayIndex[parts.weekday] ?? 0,
    };
  };
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index++;
      results[current] = await fn(items[current]);
    }
  });
  await Promise.all(workers);
  return results;
}
