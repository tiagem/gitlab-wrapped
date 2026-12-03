import { normalizeBaseUrl } from "./gitlab";

export function teamConfig() {
  const raw = process.env.GITLAB_URL;
  const token = process.env.GITLAB_TOKEN || null;
  if (!raw) return null;
  const baseUrl = normalizeBaseUrl(raw);
  return { baseUrl, token, host: new URL(baseUrl).host, accessCode: process.env.ACCESS_CODE || null };
}
