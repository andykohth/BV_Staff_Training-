import {
  createSessionCookie,
  passwordMatches,
  requestIsAdminMutation,
  sessionCookieHeader,
} from "@/lib/admin-auth";
import { allowRequest, clientKey } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!requestIsAdminMutation(request) && request.headers.get("sec-fetch-site")) {
    return Response.json({ error: "Forbidden." }, { status: 403 });
  }
  if (!allowRequest(`admin-login:${clientKey(request)}`, 12, 15 * 60 * 1000)) {
    return Response.json({ error: "Too many login attempts." }, { status: 429 });
  }
  const body = (await request.json().catch(() => ({}))) as { password?: string };
  const password = String(body.password ?? "");
  const ok = await passwordMatches(password);
  if (!ok) {
    return Response.json({ error: "Incorrect admin password." }, { status: 401 });
  }
  const token = await createSessionCookie();
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "set-cookie": sessionCookieHeader(token),
      "cache-control": "private, no-store",
    },
  });
}
