import express from "express";
import { rateLimit } from "express-rate-limit";
import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { isCrisisMessage } from "./ai.js";

const WEEK = 7 * 24 * 3600 * 1000;
const sha = (v) => createHash("sha256").update(v).digest("hex");
const hash = (password, salt = randomBytes(16).toString("hex")) => `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
export const hashPassword = hash;
const matches = (password, stored) => timingSafeEqual(Buffer.from(hash(password, stored.split(":")[0])), Buffer.from(stored));

// Private writing is encrypted, so a copied database file is not readable without DATA_KEY.
function seal(key, text) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}
function unseal(key, value) {
  const raw = Buffer.from(value, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}

const registration = z.object({
  name: z.string().trim().min(1).max(60),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(10).max(100),
}).strict();
const loginCredentials = z.union([
  z.object({ identifier: z.string().trim().min(3).max(254), password: z.string().min(10).max(100) }).strict(),
  z.object({ username: z.string().trim().min(3).max(20), password: z.string().min(10).max(100) }).strict(),
]);
const text = z.object({ body: z.string().trim().min(1).max(4000) }).strict();
const kinds = z.enum(["journal", "goal", "mood"]);
const profileSchema = z.object({
  name: z.string().trim().min(1).max(60),
  bio: z.string().trim().max(160),
  photo: z.string().max(900_000).nullable().optional(),
}).strict();
const SUPPORT = "It sounds like you may not be safe. Please contact local emergency services or a trusted adult near you now.";

export function createApi({ db, key, secure }) {
  const api = express.Router();
  const q = (sql) => db.prepare(sql);
  const fail = (res, code, error) => res.status(code).json({ error });
  const cookie = (res, value, maxAge) => res.cookie("session", value, { httpOnly: true, sameSite: "lax", secure, maxAge, path: "/" });
  const token = (req) => /(?:^|;\s*)session=([a-f0-9]{64})/.exec(req.headers.cookie ?? "")?.[1];

  api.use((req, res, next) => req.get("sec-fetch-site") === "cross-site" ? fail(res, 403, "Blocked.") : next());
  api.use((req, _res, next) => {
    const t = token(req);
    req.user = t && q("SELECT u.id, u.username, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ? AND u.role != 'suspended'").get(sha(t), Date.now());
    next();
  });
  const auth = (req, res, next) => req.user ? next() : fail(res, 401, "Please sign in.");
  const mod = (req, res, next) => req.user?.role === "moderator" ? next() : fail(res, 403, "Moderators only.");

  function startSession(res, userId) {
    const t = randomBytes(32).toString("hex");
    q("INSERT INTO sessions VALUES (?, ?, ?)").run(sha(t), userId, Date.now() + WEEK);
    cookie(res, t, WEEK);
  }

  const limit = rateLimit({ windowMs: 15 * 60_000, limit: 60, message: { error: "Too many attempts. Try again later." } });
  api.post("/auth/register", limit, (req, res) => {
    const p = registration.safeParse(req.body);
    if (!p.success) return fail(res, 400, "Enter a name, a valid email, a username with 3-20 letters, numbers or _, and a password of at least 10 characters.");
    if (q("SELECT 1 FROM users WHERE username = ?").get(p.data.username)) return fail(res, 409, "That username is taken.");
    if (q("SELECT 1 FROM users WHERE email = ?").get(p.data.email)) return fail(res, 409, "An account with that email already exists.");
    const { lastInsertRowid } = q("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)")
      .run(p.data.username, p.data.email, hash(p.data.password), "member");
    q("INSERT INTO profiles (user_id, name) VALUES (?, ?)").run(lastInsertRowid, p.data.name);
    startSession(res, lastInsertRowid);
    res.status(201).json({ username: p.data.username, role: "member" });
  });
  api.post("/auth/login", limit, (req, res) => {
    const p = loginCredentials.safeParse(req.body);
    const identifier = p.success ? ("identifier" in p.data ? p.data.identifier : p.data.username).trim().toLowerCase() : "";
    const user = p.success && q("SELECT * FROM users WHERE username = ? OR email = ?").get(identifier, identifier);
    if (!user || user.role === "suspended" || !matches(p.data.password, user.password)) return fail(res, 401, "Wrong email/username or password.");
    startSession(res, user.id);
    res.json({ username: user.username, role: user.role });
  });
  api.post("/auth/logout", (req, res) => {
    q("DELETE FROM sessions WHERE token = ?").run(sha(token(req) ?? ""));
    cookie(res, "", 0);
    res.json({ ok: true });
  });
  api.get("/auth/me", auth, (req, res) => res.json({ username: req.user.username, role: req.user.role }));
  api.delete("/auth/me", auth, (req, res) => {
    q("DELETE FROM users WHERE id = ?").run(req.user.id);
    res.json({ ok: true });
  });

  api.get("/profile", auth, (req, res) => {
    const profile = q("SELECT name, bio, photo FROM profiles WHERE user_id = ?").get(req.user.id);
    res.json(profile ?? { name: req.user.username, bio: "", photo: null });
  });
  api.put("/profile", auth, (req, res) => {
    const p = profileSchema.safeParse(req.body);
    if (!p.success) return fail(res, 400, "Invalid profile.");
    q(`INSERT INTO profiles (user_id, name, bio, photo) VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, bio = excluded.bio, photo = excluded.photo`)
      .run(req.user.id, p.data.name, p.data.bio, p.data.photo ?? null);
    res.json(p.data);
  });

  api.get("/state/:key", auth, (req, res) => {
    if (!/^[-a-z0-9_]{1,40}$/i.test(req.params.key)) return fail(res, 400, "Invalid state key.");
    const row = q("SELECT value FROM app_state WHERE user_id = ? AND key = ?").get(req.user.id, req.params.key);
    if (!row) return res.json({ value: null });
    try {
      return res.json({ value: JSON.parse(unseal(key, row.value)) });
    } catch {
      return res.json({ value: null });
    }
  });
  api.put("/state/:key", auth, (req, res) => {
    if (!/^[-a-z0-9_]{1,40}$/i.test(req.params.key)) return fail(res, 400, "Invalid state key.");
    const p = z.object({ value: z.unknown() }).strict().safeParse(req.body);
    if (!p.success) return fail(res, 400, "Invalid app state.");
    const serialized = JSON.stringify(p.data.value);
    q(`INSERT INTO app_state (user_id, key, value) VALUES (?, ?, ?)
      ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated = CURRENT_TIMESTAMP`)
      .run(req.user.id, req.params.key, seal(key, serialized));
    res.json({ ok: true });
  });

  api.get("/entries/:kind", auth, (req, res) => {
    const rows = q("SELECT id, body, created FROM entries WHERE user_id = ? AND kind = ? ORDER BY id DESC LIMIT 200").all(req.user.id, req.params.kind);
    res.json(rows.map((r) => ({ ...r, body: unseal(key, r.body) })));
  });
  api.post("/entries/:kind", auth, (req, res) => {
    const p = text.safeParse(req.body);
    if (!p.success || !kinds.safeParse(req.params.kind).success) return fail(res, 400, "Invalid entry.");
    const { lastInsertRowid } = q("INSERT INTO entries (user_id, kind, body) VALUES (?, ?, ?)").run(req.user.id, req.params.kind, seal(key, p.data.body));
    res.status(201).json({ id: Number(lastInsertRowid) });
  });
  api.delete("/entries/:id", auth, (req, res) => {
    q("DELETE FROM entries WHERE id = ? AND user_id = ?").run(req.params.id, req.user.id);
    res.json({ ok: true });
  });

  api.get("/posts", auth, (req, res) => {
    const rows = q(`SELECT p.id, p.parent_id AS parentId, p.repost_id AS repostId, p.body, p.image, p.status, p.created,
      u.username AS author,
      (SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id) AS likes,
      (SELECT 1 FROM reactions r WHERE r.post_id = p.id AND r.user_id = ?) AS liked
      FROM posts p JOIN users u ON u.id = p.user_id
      WHERE p.status = 'visible' OR p.user_id = ?
      ORDER BY p.id DESC LIMIT 200`).all(req.user.id, req.user.id);
    res.json(rows.map((row) => ({ ...row, liked: Boolean(row.liked), mine: row.author === req.user.username })));
  });
  // Comments use parentId; reposts use repostId.
  api.post("/posts", auth, (req, res) => {
    const p = z.object({
      body: z.string().trim().max(4000).optional().default(""),
      image: z.string().startsWith("data:image/").max(900_000).optional(),
      parentId: z.number().int().positive().optional(),
      repostId: z.number().int().positive().optional(),
    }).strict().safeParse(req.body);
    if (!p.success) return fail(res, 400, "Invalid post.");
    const parent = p.data.parentId ?? null;
    const repost = p.data.repostId ?? null;
    if (!p.data.body && !p.data.image && !repost) return fail(res, 400, "Write something first.");
    if (parent && !q("SELECT 1 FROM posts WHERE id = ? AND status = 'visible'").get(parent)) return fail(res, 404, "Post not found.");
    if (repost && !q("SELECT 1 FROM posts WHERE id = ? AND status = 'visible'").get(repost)) return fail(res, 404, "Post not found.");
    const crisis = isCrisisMessage(p.data.body);
    const status = crisis ? "held" : "visible";
    const { lastInsertRowid } = q("INSERT INTO posts (user_id, parent_id, repost_id, body, status, image) VALUES (?, ?, ?, ?, ?, ?)")
      .run(req.user.id, parent, repost, p.data.body, status, p.data.image ?? null);
    res.status(201).json({ id: Number(lastInsertRowid), status, ...(crisis && { support: SUPPORT }) });
  });
  api.post("/posts/:id/react", auth, (req, res) => {
    if (!q("SELECT 1 FROM posts WHERE id = ? AND status = 'visible'").get(req.params.id)) return fail(res, 404, "Post not found.");
    const existing = q("SELECT 1 FROM reactions WHERE post_id = ? AND user_id = ?").get(req.params.id, req.user.id);
    if (existing) q("DELETE FROM reactions WHERE post_id = ? AND user_id = ?").run(req.params.id, req.user.id);
    else q("INSERT INTO reactions (post_id, user_id) VALUES (?, ?)").run(req.params.id, req.user.id);
    res.json({ liked: !existing });
  });
  api.delete("/posts/:id", auth, (req, res) => {
    const done = q("DELETE FROM posts WHERE id = ? AND (user_id = ? OR ? = 'moderator')").run(req.params.id, req.user.id, req.user.role);
    done.changes ? res.json({ ok: true }) : fail(res, 404, "Post not found.");
  });
  api.post("/posts/:id/report", auth, (req, res) => {
    if (!q("SELECT 1 FROM posts WHERE id = ?").get(req.params.id)) return fail(res, 404, "Post not found.");
    q("INSERT OR IGNORE INTO reports VALUES (?, ?)").run(req.params.id, req.user.id);
    res.json({ ok: true });
  });

  api.get("/moderation", auth, mod, (_req, res) => {
    res.json(q(`SELECT p.id, p.body, p.status, u.id AS userId, u.username, (SELECT COUNT(*) FROM reports r WHERE r.post_id = p.id) AS reports
      FROM posts p JOIN users u ON u.id = p.user_id WHERE p.status = 'held' OR reports > 0`).all());
  });
  api.post("/moderation/posts/:id/:action", auth, mod, (req, res) => {
    const status = { approve: "visible", hide: "hidden" }[req.params.action];
    if (!status) return fail(res, 400, "Unknown action.");
    q("UPDATE posts SET status = ? WHERE id = ?").run(status, req.params.id);
    q("DELETE FROM reports WHERE post_id = ?").run(req.params.id);
    res.json({ ok: true });
  });
  api.post("/moderation/users/:id/suspend", auth, mod, (req, res) => {
    q("UPDATE users SET role = 'suspended' WHERE id = ? AND role = 'member'").run(req.params.id);
    res.json({ ok: true });
  });
  return { router: api, auth };
}
