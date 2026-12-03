import { demoWrapped } from "./demo";
import { buildWrapped } from "./gitlab";
import type { Progress, Wrapped } from "./types";

export type Personal = { baseUrl: string; token: string };

type LoadOptions = {
  username: string;
  year: number;
  teamMode: boolean;
  personal: Personal | null;
  teamCode: string | null;
  onProgress: (progress: Progress) => void;
  signal: AbortSignal;
};

const PERSONAL_KEY = "gitlab-wrapped:personal";
const CODE_KEY = "gitlab-wrapped:team-code";

export class TeamCodeError extends Error {}

export function readTeamCode(): string | null {
  try {
    return localStorage.getItem(CODE_KEY);
  } catch {
    return null;
  }
}

export function saveTeamCode(value: string | null) {
  try {
    if (value) localStorage.setItem(CODE_KEY, value);
    else localStorage.removeItem(CODE_KEY);
  } catch {}
}

export function readPersonal(): Personal | null {
  try {
    const raw = localStorage.getItem(PERSONAL_KEY);
    return raw ? (JSON.parse(raw) as Personal) : null;
  } catch {
    return null;
  }
}

export function savePersonal(value: Personal | null) {
  try {
    if (value) localStorage.setItem(PERSONAL_KEY, JSON.stringify(value));
    else localStorage.removeItem(PERSONAL_KEY);
  } catch {}
}

export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export async function loadWrapped(options: LoadOptions): Promise<Wrapped> {
  const { username, year, onProgress, signal } = options;
  const timeZone = browserTimeZone();

  if (username.toLowerCase() === "demo") {
    const steps = ["Finding you on GitLab", "Replaying your pushes", "Counting merge requests", "Reading your languages", "Wrapping it up"];
    for (let i = 0; i < steps.length; i++) {
      onProgress({ step: steps[i], ratio: (i + 1) / steps.length });
      await new Promise((resolve) => setTimeout(resolve, 380));
    }
    return demoWrapped(year);
  }

  if (!options.teamMode) {
    if (!options.personal) throw new Error("Add your GitLab URL and a personal access token first.");
    return buildWrapped({ ...options.personal, username, year, timeZone, onProgress, signal });
  }

  const response = await fetch(
    `/api/wrapped?u=${encodeURIComponent(username)}&year=${year}&tz=${encodeURIComponent(timeZone)}`,
    { signal, headers: options.teamCode ? { "x-team-code": options.teamCode } : {} },
  );
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (body?.code === "team_code") throw new TeamCodeError(body.error);
    throw new Error(body?.error ?? `The server answered ${response.status}.`);
  }
  if (!response.body) throw new Error("No response from the server.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline: number;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      const message = JSON.parse(line);
      if (message.type === "progress") onProgress({ step: message.step, ratio: message.ratio });
      else if (message.type === "error") throw new Error(message.error);
      else if (message.type === "done") return message.data as Wrapped;
    }
  }
  throw new Error("The server closed the connection early.");
}
