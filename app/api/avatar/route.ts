import { teamConfig } from "@/lib/server-config";

const ALLOWED = new Set(["gitlab.com", "secure.gravatar.com", "www.gravatar.com", "gravatar.com"]);

export async function GET(request: Request) {
  const target = new URL(request.url).searchParams.get("src");
  if (!target) return new Response("Missing src", { status: 400 });
  let url: URL;
  try {
    url = new URL(target);
  } catch {
    return new Response("Bad src", { status: 400 });
  }
  const config = teamConfig();
  const allowed = url.protocol === "https:" && (ALLOWED.has(url.host) || url.host === config?.host);
  if (!allowed) return new Response("Host not allowed", { status: 403 });

  const headers: HeadersInit = url.host === config?.host && config.token ? { "PRIVATE-TOKEN": config.token } : {};
  const upstream = await fetch(url, { headers, redirect: "error" }).catch(() => null);
  const type = upstream?.headers.get("content-type") ?? "";
  if (!upstream?.ok || !type.startsWith("image/")) return new Response("Not found", { status: 404 });
  return new Response(upstream.body, {
    headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400" },
  });
}
