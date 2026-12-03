import { buildWrapped, WrappedError } from "@/lib/gitlab";
import { teamConfig } from "@/lib/server-config";
import type { Wrapped } from "@/lib/types";

export const maxDuration = 60;

const cache = new Map<string, { at: number; data: Wrapped }>();
const TTL = 15 * 60 * 1000;

export async function GET(request: Request) {
  const config = teamConfig();
  if (!config) {
    return Response.json({ error: "Team mode isn't set up on this deployment." }, { status: 501 });
  }
  if (config.accessCode && request.headers.get("x-team-code")?.trim() !== config.accessCode) {
    return Response.json({ error: "That team code isn't right.", code: "team_code" }, { status: 401 });
  }
  const url = new URL(request.url);
  const username = (url.searchParams.get("u") ?? "").trim().replace(/^@/, "").toLowerCase();
  const year = Number(url.searchParams.get("year")) || new Date().getUTCFullYear();
  const timeZone = url.searchParams.get("tz") || process.env.TIME_ZONE || "Europe/Lisbon";
  const key = `${username}:${year}:${timeZone}`;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) => controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
      try {
        const cached = cache.get(key);
        if (cached && Date.now() - cached.at < TTL) {
          send({ type: "done", data: cached.data });
        } else {
          const data = await buildWrapped({
            baseUrl: config.baseUrl,
            token: config.token,
            username,
            year,
            timeZone,
            signal: request.signal,
            onProgress: (progress) => send({ type: "progress", ...progress }),
          });
          cache.set(key, { at: Date.now(), data });
          send({ type: "done", data });
        }
      } catch (error) {
        const status = error instanceof WrappedError ? error.status : 500;
        const message = error instanceof WrappedError ? error.message : "Something went wrong while talking to GitLab.";
        send({ type: "error", status, error: message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
