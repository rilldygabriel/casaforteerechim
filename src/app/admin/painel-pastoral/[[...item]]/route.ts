import { readFile } from "node:fs/promises";
import path from "node:path";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabaseServiceClient } from "@/lib/supabase/service";
import {
  canOpenPastoral,
  PASTORAL_OWNER,
  validState,
  relations,
} from "@/lib/pastoral-policy";
import svg from "@/pastoral/icons.json";

export const dynamic = "force-dynamic";
type Context = { params: Promise<{ item?: string[] }> };
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
};
const stop = (status: number) => new Response(null, { status, headers });

async function access() {
  const client = await getSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user || user.id !== PASTORAL_OWNER) return null;
  const profile = await client
    .from("member_profiles")
    .select("is_admin,approval_status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (profile.error || !canOpenPastoral(user.id, profile.data)) return null;
  return client;
}
const assets = new Map([
  ["index.html", "text/html; charset=utf-8"],
  ["app.js", "text/javascript; charset=utf-8"],
  ["tempo.js", "text/javascript; charset=utf-8"],
  ["hud.js", "text/javascript; charset=utf-8"],
  ["styles.css", "text/css; charset=utf-8"],
  ["manrope.woff2", "font/woff2"],
  ["chakra.woff2", "font/woff2"],
  ["orbitron.woff2", "font/woff2"],
]);
export async function GET(request: Request, ctx: Context) {
  const parts = (await ctx.params).item ?? [];
  const client = await access();
  if (!client) {
    if (!parts.length)
      return new Response(null, {
        status: 303,
        headers: { ...headers, Location: "/admin" },
      });
    return stop(403);
  }
  const [item = "index.html", id] = parts;
  const type = assets.get(item);
  if (type && parts.length <= 1) {
    const file = await readFile(path.join(process.cwd(), "src/pastoral", item));
    return new Response(new Uint8Array(file), {
      headers: { ...headers, "Content-Type": type },
    });
  }
  const service = getSupabaseServiceClient();
  if (item === "photo" && parts.length === 2 && /^[\da-f-]{36}$/.test(id)) {
    const { data } = await service
      .from("member_profiles")
      .select("photo_url")
      .eq("user_id", id)
      .maybeSingle();
    const name = data?.photo_url;
    if (
      typeof name !== "string" ||
      !name.startsWith(id + "/") ||
      !/^[-a-f0-9]{36}\/[-a-f0-9]{36}\.webp$/.test(name)
    )
      return stop(404);
    const photo = await service.storage
      .from("member-profile-photos")
      .download(name);
    if (photo.error || !photo.data) return stop(404);
    return new Response(photo.data, {
      headers: { ...headers, "Content-Type": "image/webp" },
    });
  }
  if (item !== "data" || parts.length !== 1) return stop(404);
  const [directory, personal] = await Promise.all([
    service.rpc("pastoral_panel_directory"),
    client
      .from("pastoral_panel")
      .select("state,version")
      .eq("owner_id", PASTORAL_OWNER)
      .single(),
  ]);
  if (
    directory.error ||
    !directory.data ||
    personal.error ||
    !personal.data ||
    !validState(personal.data.state)
  )
    return stop(503);
  return Response.json(
    {
      base: {
        ...directory.data,
        relations,
        imported: new Date().toISOString(),
      },
      svg,
      ...personal.data,
    },
    { headers },
  );
}

export async function POST(request: Request, ctx: Context) {
  const parts = (await ctx.params).item ?? [];
  if (parts.length !== 1 || parts[0] !== "save") return stop(404);
  if (
    request.headers.get("origin") !== new URL(request.url).origin ||
    request.headers.get("content-type") !== "application/json" ||
    request.headers.get("x-pastoral") !== "1"
  )
    return stop(403);
  const client = await access();
  if (!client) return stop(403);
  if (Number(request.headers.get("content-length")) > 3500000) return stop(413);
  const raw = await request.text();
  if (raw.length > 3500000) return stop(413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return stop(400);
  }
  if (
    !Number.isSafeInteger(body?.version) ||
    body.version < 0 ||
    !validState(body.state)
  )
    return stop(400);
  const result = await client
    .from("pastoral_panel")
    .update({
      state: body.state,
      version: body.version + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("owner_id", PASTORAL_OWNER)
    .eq("version", body.version)
    .select("version")
    .maybeSingle();
  if (result.error) return stop(503);
  return result.data ? Response.json(result.data, { headers }) : stop(409);
}
