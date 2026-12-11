import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { createApp } from "../server/app.js";
import { openDb } from "../server/db.js";

test("open registration, private journal, held post and permissions", async (t) => {
  const db = openDb(":memory:");
  const server = createApp({ db, key: Buffer.alloc(32, 1) }).listen(0);
  t.after(() => server.close());
  let cookie = "";
  const call = async (url, body, method) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api${url}`, {
      method: method ?? (body ? "POST" : "GET"), headers: { "Content-Type": "application/json", cookie }, body: body && JSON.stringify(body),
    });
    cookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    return { status: res.status, data: await res.json() };
  };
  const user = { name: "Test Girl", username: "test_girl", email: "test@example.com", password: "long-password-1" };
  assert.equal((await call("/entries/journal")).status, 401);
  assert.equal((await call("/auth/register", user)).status, 201);
  assert.equal((await call("/state/psychology_journey", { value: { savedIds: ["calm-break"] } }, "PUT")).status, 200);
  assert.deepEqual((await call("/state/psychology_journey")).data.value.savedIds, ["calm-break"]);
  await call("/entries/journal", { body: "my secret" });
  assert.notEqual(db.prepare("SELECT body FROM entries").get().body, "my secret");
  assert.equal((await call("/entries/journal")).data[0].body, "my secret");
  assert.equal((await call("/posts", { body: "I want to die" })).data.status, "held");
  const visiblePost = await call("/posts", { body: "A new community update" });
  assert.equal(visiblePost.status, 201);
  assert.equal(visiblePost.data.status, "visible");
  const feed = await call("/posts");
  assert.equal(feed.data.some((post) => post.body === "A new community update"), true);
  assert.equal((await call("/moderation")).status, 403);
});

test("private growth, journal and app state stay separate per user", async (t) => {
  const db = openDb(":memory:");
  const server = createApp({ db, key: Buffer.alloc(32, 2) }).listen(0);
  t.after(() => server.close());

  const register = async (username, password) => {
    let cookie = "";
    const call = async (url, body, method) => {
      const res = await fetch(`http://127.0.0.1:${server.address().port}/api${url}`, {
        method: method ?? (body ? "POST" : "GET"),
        headers: { "Content-Type": "application/json", cookie },
        body: body && JSON.stringify(body),
      });
      cookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
      return { status: res.status, data: await res.json() };
    };
    assert.equal((await call("/auth/register", { name: username, username, email: `${username}@example.com`, password })).status, 201);
    return call;
  };

  const first = await register("first_girl", "first-password");
  await first("/entries/journal", { body: "first user private diary" });
  await first("/entries/goal", { body: "first user private goal" });
  await first("/state/home", { value: { quoteSaved: true } }, "PUT");
  await first("/state/psychology_journey", { value: { wins: [{ id: "one", title: "First win", note: "", date: "2026-12-10", favorite: false }] } }, "PUT");

  const second = await register("second_girl", "second-password");
  assert.deepEqual((await second("/entries/journal")).data, []);
  assert.deepEqual((await second("/entries/goal")).data, []);
  assert.equal((await second("/state/home")).data.value, null);
  assert.equal((await second("/state/psychology_journey")).data.value, null);

  await second("/entries/journal", { body: "second user private diary" });
  await second("/entries/goal", { body: "second user private goal" });

  assert.equal((await first("/entries/journal")).data.length, 1);
  assert.equal((await first("/entries/journal")).data[0].body, "first user private diary");
  assert.equal((await first("/entries/goal")).data[0].body, "first user private goal");
  assert.equal((await second("/entries/journal")).data[0].body, "second user private diary");
  assert.equal((await second("/entries/goal")).data[0].body, "second user private goal");
});

test("registration and email login preserve and terminate authentication sessions", async (t) => {
  const db = openDb(":memory:");
  const server = createApp({ db, key: Buffer.alloc(32, 3) }).listen(0);
  t.after(() => server.close());
  let cookie = "";
  const call = async (url, body, method) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${url}`, {
      method: method ?? (body ? "POST" : "GET"),
      headers: { "Content-Type": "application/json", ...(cookie ? { cookie } : {}) },
      body: body && JSON.stringify(body),
    });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0];
    return { status: response.status, data: await response.json(), response };
  };

  const account = { name: "New Member", username: "new_member", email: "New.Member@example.com", password: "a-secure-password" };
  assert.equal((await call("/auth/register", { ...account, email: "not-an-email" })).status, 400);
  assert.equal((await call("/auth/register", { ...account, password: "short" })).status, 400);
  const registered = await call("/auth/register", account);
  assert.equal(registered.status, 201);
  assert.match(registered.response.headers.get("set-cookie"), /HttpOnly/i);
  assert.match(registered.response.headers.get("set-cookie"), /SameSite=Lax/i);
  assert.notEqual(db.prepare("SELECT password FROM users WHERE username = ?").get(account.username).password, account.password);
  assert.equal((await call("/profile")).data.name, account.name);
  assert.equal((await call("/auth/me")).data.username, account.username);

  const duplicate = await call("/auth/register", { ...account, username: "another_member", email: account.email.toLowerCase() });
  assert.equal(duplicate.status, 409);
  assert.match(duplicate.data.error, /email already exists/i);
  assert.equal((await call("/auth/register", { ...account, email: "another@example.com" })).status, 409);

  await call("/auth/logout", {}, "POST");
  assert.equal((await call("/auth/me")).status, 401);
  assert.equal((await call("/auth/login", { identifier: account.email, password: "incorrect-password" })).status, 401);
  assert.equal((await call("/auth/login", { identifier: "new.member@example.com", password: account.password })).status, 200);
  assert.equal((await call("/auth/me")).data.username, account.username);
  await call("/auth/logout", {}, "POST");
  assert.equal((await call("/auth/me")).status, 401);
  assert.equal((await call("/auth/login", { identifier: account.username, password: account.password })).status, 200);
  assert.equal((await call("/auth/me")).data.username, account.username);
});

test("existing user databases gain email support without losing accounts", (t) => {
  const directory = mkdtempSync(path.join(tmpdir(), "my-comeback-migration-"));
  const file = path.join(directory, "comeback.db");
  const legacyDb = new DatabaseSync(file);
  legacyDb.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member', created TEXT DEFAULT CURRENT_TIMESTAMP);
    INSERT INTO users (username, password) VALUES ('legacy_member', 'existing-hash');`);
  legacyDb.close();

  const db = openDb(file);
  t.after(() => {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  });
  assert.equal(db.prepare("SELECT username, email, password FROM users WHERE id = 1").get().username, "legacy_member");
  assert.equal(db.prepare("SELECT email FROM users WHERE id = 1").get().email, null);
  db.prepare("UPDATE users SET email = ? WHERE id = 1").run("legacy@example.com");
  db.prepare("INSERT INTO users (username, email, password) VALUES (?, ?, ?)").run("second_member", "second@example.com", "hash");
  assert.throws(() => db.prepare("UPDATE users SET email = ? WHERE username = ?").run("legacy@example.com", "second_member"));
});
