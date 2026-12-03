import assert from "node:assert/strict";
import { test } from "node:test";
import { createUsernameLoginHandler } from "../server/auth.js";
import { createApp } from "../server/app.js";

async function callHandler(handler, body, method = "POST") {
  const headers = {};
  let responseBody = "";
  const response = {
    statusCode: 200,
    setHeader(name, value) { headers[name.toLowerCase()] = value; },
    end(value = "") { responseBody = value; },
  };
  await handler({ method, body }, response);
  return { status: response.statusCode, headers, body: JSON.parse(responseBody) };
}

test("username login verifies through Supabase without returning the account email", async () => {
  const requests = [];
  const handler = createUsernameLoginHandler({
    supabaseUrl: "https://project.supabase.co",
    anonKey: "public-key",
    serviceRoleKey: "private-server-key",
    fetchImpl: async (url, options) => {
      requests.push({ url: String(url), options });
      if (String(url).includes("/rest/v1/member_profiles")) {
        return { ok: true, json: async () => [{ email: "private@example.test" }] };
      }
      return {
        ok: true,
        json: async () => ({
          access_token: "access-token",
          refresh_token: "refresh-token",
          user: { email: "private@example.test" },
        }),
      };
    },
  });

  const result = await callHandler(handler, { username: "My.User", password: "correct horse battery" });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { session: { access_token: "access-token", refresh_token: "refresh-token" } });
  assert.equal(JSON.stringify(result.body).includes("private@example.test"), false);
  assert.equal(requests.length, 2);
  assert.match(requests[0].url, /username=eq\.my\.user/);
  assert.match(requests[0].options.headers.Authorization, /private-server-key/);
  assert.equal(JSON.parse(requests[1].options.body).email, "private@example.test");
  assert.equal(requests[1].options.headers.apikey, "public-key");
});

test("unknown usernames receive the same sign-in error without revealing email", async () => {
  const authEmails = [];
  const handler = createUsernameLoginHandler({
    supabaseUrl: "https://project.supabase.co",
    anonKey: "public-key",
    serviceRoleKey: "private-server-key",
    fetchImpl: async (url, options) => {
      if (String(url).includes("/rest/v1/member_profiles")) return { ok: true, json: async () => [] };
      authEmails.push(JSON.parse(options.body).email);
      return { ok: false, json: async () => ({}) };
    },
  });
  const result = await callHandler(handler, { username: "not-a-user", password: "incorrect password" });
  assert.equal(result.status, 401);
  assert.match(result.body.error, /Username or password is incorrect/);
  assert.equal(authEmails.length, 1);
  assert.match(authEmails[0], /@invalid\.example$/);
});

test("username login rate-limits repeated attempts from the same client", async () => {
  const handler = createUsernameLoginHandler({
    supabaseUrl: "https://project.supabase.co",
    anonKey: "public-key",
    serviceRoleKey: "private-server-key",
    fetchImpl: async (url) => String(url).includes("/rest/v1/member_profiles")
      ? { ok: true, json: async () => [] }
      : { ok: false, json: async () => ({}) },
  });
  let lastResponse;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    lastResponse = await callHandler(handler, { username: "not-a-user", password: "incorrect password" });
    assert.equal(lastResponse.status, 401);
  }
  const limited = await callHandler(handler, { username: "not-a-user", password: "incorrect password" });
  assert.equal(limited.status, 429);
});

test("username login rejects malformed requests and reports missing server configuration", async () => {
  let requests = 0;
  const invalidHandler = createUsernameLoginHandler({
    supabaseUrl: "https://project.supabase.co",
    anonKey: "public-key",
    serviceRoleKey: "private-server-key",
    fetchImpl: async () => { requests += 1; throw new Error("Should not be called"); },
  });
  const invalid = await callHandler(invalidHandler, { username: "x", password: "password" });
  assert.equal(invalid.status, 400);
  assert.equal(requests, 0);

  const unconfigured = await callHandler(createUsernameLoginHandler({
    supabaseUrl: "",
    anonKey: "",
    serviceRoleKey: "",
  }), { username: "user.name", password: "a secure password" });
  assert.equal(unconfigured.status, 503);
});

test("the Express and Vercel-compatible login endpoint accepts JSON requests", async () => {
  const app = createApp({
    authOptions: {
      supabaseUrl: "https://project.supabase.co",
      anonKey: "public-key",
      serviceRoleKey: "private-server-key",
      fetchImpl: async (url) => String(url).includes("/rest/v1/member_profiles")
        ? { ok: true, json: async () => [{ email: "private@example.test" }] }
        : { ok: true, json: async () => ({ access_token: "access", refresh_token: "refresh" }) },
    },
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "my.user", password: "a secure password" }),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { session: { access_token: "access", refresh_token: "refresh" } });
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
