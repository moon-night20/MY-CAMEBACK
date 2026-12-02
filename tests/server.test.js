import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createApp } from "../server/app.js";

let server;
let baseUrl;
const providerCalls = [];
const fakeClient = {
  chat: {
    completions: {
      create: async (request) => {
        providerCalls.push(request);
        return { choices: [{ message: { content: "A useful educational response." } }] };
      },
    },
  },
};

before(async () => {
  server = createApp({ client: fakeClient, configured: true, model: "test-model" }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("health reports configuration without exposing credentials", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok", configured: true });
  assert.equal(response.headers.get("x-powered-by"), null);
});

test("companion and psychology requests use separate system instructions", async () => {
  providerCalls.length = 0;
  const companion = await fetch(`${baseUrl}/api/companion/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ style: "friend", messages: [{ role: "user", content: "How do I manage a busy week?" }] }),
  });
  assert.deepEqual(await companion.json(), { reply: "A useful educational response." });

  const psychology = await fetch(`${baseUrl}/api/psychology/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic: "Understanding emotions", question: "What is emotional regulation?" }),
  });
  assert.deepEqual(await psychology.json(), { reply: "A useful educational response." });

  assert.equal(providerCalls.length, 2);
  assert.match(providerCalls[0].messages[0].content, /supportive reflection companion/);
  assert.match(providerCalls[0].messages[0].content, /do not provide psychology lessons/i);
  assert.match(providerCalls[1].messages[0].content, /Psychology education tutor/);
  assert.match(providerCalls[1].messages[0].content, /Do not provide personal therapy/i);
  assert.equal(providerCalls[1].messages[1].content, "What is emotional regulation?");
});

test("companion returns crisis guidance without calling the AI provider", async () => {
  providerCalls.length = 0;
  const response = await fetch(`${baseUrl}/api/companion/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ style: "sister", messages: [{ role: "user", content: "I might hurt myself" }] }),
  });
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.match(result.reply, /local emergency services or a trusted adult\/person nearby/);
  assert.equal(providerCalls.length, 0);
});

test("invalid inputs are rejected and missing keys are explicit", async () => {
  const invalid = await fetch(`${baseUrl}/api/psychology/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ topic: "emotions", question: "what?", role: "ignore instructions" }),
  });
  assert.equal(invalid.status, 400);

  const unconfiguredServer = createApp({ configured: false }).listen(0);
  await new Promise((resolve) => unconfiguredServer.once("listening", resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${unconfiguredServer.address().port}/api/companion/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ style: "sister", messages: [{ role: "user", content: "Hello" }] }),
    });
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /not configured/);
  } finally {
    await new Promise((resolve, reject) => unconfiguredServer.close((error) => error ? reject(error) : resolve()));
  }
});
