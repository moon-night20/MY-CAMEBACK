# MY COMEBACK

**Your story. Your growth. Your comeback.**

MY COMEBACK is a responsive web app for reflection, general psychology education, and personal growth. The companion gives instant, guided replies locally; the separate Psychology tutor can use the optional Node.js AI backend.

> **Important:** This is not a medical or mental-health service, and AI answers can be incomplete or wrong. It is not configured for crisis support or ready for public use by adults or teenagers. Do not enter sensitive or identifying information.

## Backend and database (new)

Needs Node.js 22.13+. The database is SQLite (`data/comeback.db`).

1. `npm install`, then `cp .env.example .env`
2. Generate and save the required encryption key in `.env`:

  ```sh
  node --input-type=module -e 'import { randomBytes } from "node:crypto"; import { chmodSync, readFileSync, writeFileSync } from "node:fs"; const path = ".env"; const env = readFileSync(path, "utf8"); if (!/^DATA_KEY=$/m.test(env)) throw new Error("DATA_KEY is already set; refusing to replace it."); writeFileSync(path, env.replace(/^DATA_KEY=$/m, `DATA_KEY=${randomBytes(32).toString("hex")}`)); chmodSync(path, 0o600);'
  ```

3. Run `npm run dev`.

The account flow supports pseudonymous usernames, unique email addresses, scrypt-hashed passwords, and persistent HTTP-only cookie sessions. Sign-in, registration, journal, goals, and Psychology journey state use the SQLite-backed API.

## Run the app on your computer

### Requirements

- Node.js 20 or newer
- npm (included with Node.js)

Check that they are installed:

```sh
node --version
npm --version
```

### Install and start

From the project directory, install dependencies, create a private environment file, and start both the API backend and the Vite frontend:

```sh
npm install
cp .env.example .env
node --input-type=module -e 'import { randomBytes } from "node:crypto"; import { chmodSync, readFileSync, writeFileSync } from "node:fs"; const path = ".env"; const env = readFileSync(path, "utf8"); if (!/^DATA_KEY=$/m.test(env)) throw new Error("DATA_KEY is already set; refusing to replace it."); writeFileSync(path, env.replace(/^DATA_KEY=$/m, `DATA_KEY=${randomBytes(32).toString("hex")}`)); chmodSync(path, 0o600);'
npm run dev
```

Open the frontend address printed by Vite, usually `http://localhost:5173/`. The backend listens on port `3001` and Vite proxies `/api` requests to it. Keep the terminal running while you use the app; press **Ctrl+C** to stop both services.

### Deploy the frontend and API

The Vercel frontend needs a live API backend. `vercel.json` forwards `/api/*` to the Render service, and `render.yaml` describes the existing Express API with a persistent disk for SQLite. Deploy the Render blueprint from this repository first; it generates `DATA_KEY` for the service and stores the database on its disk. The configured Render service name must remain `my-cameback-moon-night20-api` so its URL matches the Vercel rewrite. The Render Starter plan and persistent disk are paid resources. Then deploy the `cameback` branch to Vercel; registration and login requests will use the same Vercel origin and preserve HTTP-only session cookies.

### Configure AI-powered Psychology Q&A (optional)

The app does not include an API key. Create an OpenAI API key through your OpenAI account, then add it to `.env` on the server:

```dotenv
OPENAI_API_KEY=your_private_key
OPENAI_MODEL=gpt-4o-mini
PORT=3001
```

Restart the backend after changing `.env`. The key must remain server-side; never put it in React code, `VITE_*` variables, screenshots, or GitHub. `.env` is ignored by Git. The companion works without this setup and does not send chat messages to an AI service. Without a valid key, Psychology shows its saved topic overview; these are not generated answers. Add a valid key to enable generated Psychology answers. You are responsible for your API account, usage, and charges.

## Features

- **Home:** Choose a mood, add an optional check-in note, and explore suggested daily activities and progress.
- **Video:** Browse short inspirational captions with a nature video and native playback controls.
- **Companion:** Instant guided reflection in three conversation styles, running locally in the browser with no API key or network request. Replies use simple prompts and are not generated AI. This is not therapy, diagnosis, medical advice, or crisis response.
- **Psychology:** An in-page dashboard with overview, psychologist guidance, personal support notes, a seven-category Healing & Growth Journey, learning, optional practice, reflections, and safety information. Activities can be started, saved, explored, skipped, and rated; users can record optional wins, weekly reflections, and interests. Journey data is stored in this browser only. The existing educational Q&A remains under **My Learning**.
- **Profile:** Edit the display name and introduction, choose a profile photo from your device, and see your recent posts and reposts.
- **Journal:** Write private reflections in the current page session.
- **Growth:** Set personal intentions and review suggested activities.
- **Support:** Review the support and safety information. Location-specific support contacts are not configured.
- **Community feed:** Create text or photo posts, react, comment, repost, and remove your own posts. Search finds community posts and learning topics. Profile photos and feed data are stored in this browser's local storage.

The layout adapts to different screen sizes. The app requires an account to open the platform. Registration uses a display name or nickname, a pseudonymous username, email, and password. Passwords are stored as scrypt hashes; sessions use expiring HTTP-only cookies and remain active after refresh. When the optional Psychology AI service is configured, each Psychology question is sent to the backend and then to OpenAI. Companion messages and replies are handled locally in the browser and are not sent to an AI provider. Chat history is held in page memory only and is not stored in an app database.

The Psychology journey is a front-end demonstration, not a clinical service. Its sample activities and lessons have not been professionally reviewed, and the app has no psychologist directory, appointments, assigned professionals, clinical support plans, or administrator content review. Support-plan entries are personal notes only, not clinician recommendations. Journey entries are encrypted in the account database with `DATA_KEY`; anyone with the key and database file can access them. Avoid entering sensitive information and use the in-app clear-data control when needed. This demo is not ready for public use by minors.

## Data and privacy

Account usernames, normalized email addresses, password hashes, roles, and session records are stored in the SQLite database. Passwords are never stored in plain text. Journal entries, goals, check-ins, and app state stored through the API are encrypted with `DATA_KEY`; keep that key private and backed up because losing it makes encrypted data unreadable. Profile details and photos, community posts, reactions, and comments may be stored by the app; protect the database file and avoid entering sensitive information. Companion messages stay in your browser. Psychology questions leave your browser only when the optional AI service is configured, and are processed under the API account's applicable data controls and terms. The server does not intentionally log message contents.

Avoid entering real names, contact details, health information, or other sensitive or identifying content. AI systems can make mistakes. Neither feature is a therapist, cannot provide emergency support, and should not be relied on in a crisis. If you may be in immediate danger, contact local emergency services or a trusted person nearby. The companion includes a basic emergency-language response, but this is not monitoring, risk assessment, or a substitute for human support.

## Build and preview

Create an optimized production build:

```sh
npm run build
```

The build runs the TypeScript project checks and writes the static site to `dist/`. Start the production Node.js server, which serves both the app and API:

```sh
npm start
```

Set `NODE_ENV=production`, `DATA_KEY`, `DATABASE_PATH`, `OPENAI_API_KEY`, and (if needed) `PORT` in the hosting provider's private environment settings. Keep `DATA_KEY` stable and backed up; changing it makes existing encrypted entries unreadable. For local frontend preview only, use `npm run preview`; it does not proxy to the API.

Run the backend tests with:

```sh
npm test
```

## Backend boundaries

- `POST /api/companion/chat` accepts one of the supported companion styles and a short conversation history. It has a supportive-reflection system prompt, request validation, a response limit, and a basic emergency-language response.
- `POST /api/psychology/ask` accepts only a topic and one educational question. It has a separate education-only system prompt and does not receive companion conversation history.
- `GET /api/health` reports whether a server-side API key is configured; it never returns the key.
- Authentication uses scrypt password hashes, unique usernames and email addresses, expiring hashed session tokens, and HTTP-only SameSite cookies. The cookie is Secure in production and non-Secure for local HTTP development.
- AI endpoints are limited to 10 requests per IP per minute, requests have small body limits, and production responses include security headers.

These are baseline engineering safeguards, not a complete safety or security review. There is no age verification, durable consent record, per-user quota, abuse monitoring, parental-consent flow, or clinical oversight. Since the intended audience includes teenagers, do **not** make this publicly available to minors until a qualified privacy, legal, child-safety, clinical, and security review has defined and implemented the required protections. IP-based limits alone are not suitable cost controls for a public service.

## Tech stack

- React 18
- TypeScript
- Vite
- Node.js and Express
- OpenAI Node SDK (API key stays on the server)
- Zod request validation, Helmet security headers, and Express rate limiting
- Lucide React icons
- DM Sans and Playfair Display web fonts (loaded from Google Fonts)

## Project layout

```text
public/                  Static assets served as-is
  videos/
    gentle-growth.mp4    Inspirational flower video
src/
  App.tsx                App views and front-end interactions
  PsychologyJourney.tsx  Psychology dashboard and local journey activities
  main.tsx               React entry point
  styles.css             Responsive styles
server/
  app.js                 Express API and production static hosting
  ai.js                  Separate companion and psychology endpoints/prompts
  index.js               Server startup and private environment loading
tests/
  server.test.js         API boundary and safety behavior tests
vite.config.ts           Development API proxy
vercel.json              Vercel API rewrite to the persistent backend
render.yaml              Render API service and persistent SQLite disk
index.html               HTML document and page metadata
package.json             Scripts and dependencies
.env.example             Safe environment-variable template
```

## Video attribution

`public/videos/gentle-growth.mp4` is the flower video from the MDN interactive examples CC0 video collection: [interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4).

## Before using this as a real service

This project remains a prototype. It does not include age verification, a mobile app, verified professional listings, appointments, or professionally reviewed learning materials. Before any public launch—especially for teenagers—add the appropriate age and guardian-consent process, reviewed privacy and data-retention practices, independent security and safeguarding review, human moderation and support escalation, production-grade abuse and cost controls, and professionally reviewed content. Do not present either AI feature as clinical care.
