import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAiRouter } from "./ai.js";
import { createUsernameLoginHandler } from "./auth.js";

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ client, configured, model, production = false, authOptions } = {}) {
  const app = express();
  const usernameLoginHandler = createUsernameLoginHandler(authOptions);
  const supabaseOrigin = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : null;
  app.disable("x-powered-by");
  app.use(helmet({
    contentSecurityPolicy: production ? {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:"],
        mediaSrc: ["'self'"],
        connectSrc: ["'self'", ...(supabaseOrigin ? [supabaseOrigin] : [])],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
        formAction: ["'self'"],
      },
    } : false,
  }));
  app.post("/api/auth/login", express.json({ limit: "4kb", strict: true }), rateLimit({
    windowMs: 15 * 60_000,
    limit: 8,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many sign-in attempts. Please wait and try again." },
  }), usernameLoginHandler);
  app.use("/api", express.json({ limit: "8kb", strict: true }));
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", configured: Boolean(configured && client) });
  });
  app.use("/api", rateLimit({
    windowMs: 60_000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests. Please wait a minute and try again." },
  }));
  app.use("/api", createAiRouter({ client, configured, model }));

  if (production) {
    const distDirectory = path.resolve(serverDirectory, "../dist");
    app.use(express.static(distDirectory, { index: false, maxAge: "1h" }));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(distDirectory, "index.html"));
    });
  }

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });
  app.use((error, _req, res, _next) => {
    if (error?.type === "entity.too.large") {
      return res.status(413).json({ error: "Request is too large." });
    }
    if (error instanceof SyntaxError && "body" in error) {
      return res.status(400).json({ error: "Request body must be valid JSON." });
    }
    console.error("Unhandled server error.", error?.message);
    return res.status(500).json({ error: "An unexpected server error occurred." });
  });
  return app;
}
