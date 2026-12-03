import { z } from "zod";

const loginSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9._-]+$/),
  password: z.string().min(1).max(128),
}).strict();

function jsonResponse(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

export function createUsernameLoginHandler({
  supabaseUrl = process.env.SUPABASE_URL,
  anonKey = process.env.SUPABASE_ANON_KEY,
  serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY,
  fetchImpl = fetch,
} = {}) {
  const attempts = new Map();
  return async function usernameLoginHandler(req, res) {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return jsonResponse(res, 405, { error: "Method not allowed." });
    }

    const now = Date.now();
    const forwardedFor = req.headers?.["x-forwarded-for"];
    const clientIp = req.ip
      ?? req.socket?.remoteAddress
      ?? (typeof forwardedFor === "string" ? forwardedFor.split(",")[0].trim() : "unknown");
    const attempt = attempts.get(clientIp);
    if (attempt && now - attempt.startedAt < 15 * 60_000 && attempt.count >= 8) {
      return jsonResponse(res, 429, { error: "Too many sign-in attempts. Please wait and try again." });
    }
    if (!attempt || now - attempt.startedAt >= 15 * 60_000) {
      attempts.set(clientIp, { startedAt: now, count: 1 });
    } else {
      attempt.count += 1;
    }
    if (attempts.size > 10_000) {
      for (const [ip, entry] of attempts) {
        if (now - entry.startedAt >= 15 * 60_000) attempts.delete(ip);
      }
    }

    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return jsonResponse(res, 400, { error: "Enter a valid username and password." });
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return jsonResponse(res, 503, { error: "Account sign-in is not configured yet." });
    }

    const username = parsed.data.username.toLowerCase();
    const baseUrl = supabaseUrl.replace(/\/+$/, "");
    let email;
    try {
      const lookupUrl = new URL(`${baseUrl}/rest/v1/member_profiles`);
      lookupUrl.searchParams.set("select", "email");
      lookupUrl.searchParams.set("username", `eq.${username}`);
      lookupUrl.searchParams.set("limit", "1");
      const lookup = await fetchImpl(lookupUrl, {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!lookup.ok) {
        console.error("Username lookup failed.", lookup.status);
        return jsonResponse(res, 503, { error: "Sign-in is temporarily unavailable. Please try again." });
      }
      const rows = await lookup.json();
      if (!Array.isArray(rows) || (rows.length > 0 && typeof rows[0]?.email !== "string")) {
        console.error("Username lookup returned an invalid response.");
        return jsonResponse(res, 503, { error: "Sign-in is temporarily unavailable. Please try again." });
      }
      email = rows[0]?.email;
    } catch (error) {
      console.error("Username lookup failed.", error instanceof Error ? error.message : "Unknown error");
      return jsonResponse(res, 503, { error: "Sign-in is temporarily unavailable. Please try again." });
    }

    // Use the same password-verification request for unknown usernames so the
    // endpoint never reveals whether a username is registered.
    const loginEmail = email ?? `unknown-${username}@invalid.example`;
    try {
      const signIn = await fetchImpl(`${baseUrl}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: {
          apikey: anonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: loginEmail, password: parsed.data.password }),
        signal: AbortSignal.timeout(8000),
      });
      if (!signIn.ok) {
        if (signIn.status >= 500 || signIn.status === 429) {
          return jsonResponse(res, 503, { error: "Sign-in is temporarily unavailable. Please try again." });
        }
        return jsonResponse(res, 401, { error: "Username or password is incorrect, or email verification is still required." });
      }
      const session = await signIn.json();
      if (typeof session.access_token !== "string" || typeof session.refresh_token !== "string") {
        console.error("Password sign-in returned an invalid session.");
        return jsonResponse(res, 503, { error: "Sign-in is temporarily unavailable. Please try again." });
      }
      return jsonResponse(res, 200, {
        session: {
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        },
      });
    } catch (error) {
      console.error("Password sign-in failed.", error instanceof Error ? error.message : "Unknown error");
      return jsonResponse(res, 503, { error: "Sign-in is temporarily unavailable. Please try again." });
    }
  };
}
