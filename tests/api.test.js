import assert from "node:assert/strict";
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
  const user = { username: "test_girl", password: "long-password-1" };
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
    assert.equal((await call("/auth/register", { username, password })).status, 201);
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
