import "dotenv/config";
import OpenAI from "openai";
import { createApp } from "./app.js";
import { openDb } from "./db.js";

const port = Number(process.env.PORT ?? 3001);
const apiKey = process.env.OPENAI_API_KEY?.trim();
const configured = Boolean(apiKey);
const client = configured ? new OpenAI({ apiKey, timeout: 30_000, maxRetries: 1 }) : null;
const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
const production = process.env.NODE_ENV === "production";

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}

const key = Buffer.from(process.env.DATA_KEY ?? "", "hex");
if (key.length !== 32) throw new Error("Set DATA_KEY in .env to 64 hex characters (see README).");
const app = createApp({ client, configured, model, production, db: openDb(process.env.DATABASE_PATH), key });
app.listen(port, production ? "0.0.0.0" : "127.0.0.1", () => {
  console.log(`MY COMEBACK server listening on port ${port}.`);
  if (!configured) {
    console.warn("OPENAI_API_KEY is not configured. AI features will return an unavailable response.");
  }
});
