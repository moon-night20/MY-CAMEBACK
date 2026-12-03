# MY COMEBACK

**Your story. Your growth. Your comeback.**

MY COMEBACK is a responsive web app for reflection, general psychology education, and personal growth. The companion gives instant, guided replies locally; the separate Psychology tutor can use the optional Node.js AI backend.

> **Important:** This is not a medical or mental-health service, and AI answers can be incomplete or wrong. It is not configured for crisis support or ready for public use by adults or teenagers. Do not enter sensitive or identifying information.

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
npm run dev
```

Before using the app, complete the Supabase account setup below and add the credentials to `.env`. Open the frontend address printed by Vite, usually `http://localhost:5173/`. The backend listens on port `3001` and Vite proxies `/api` requests to it. Keep the terminal running while you use the app; press **Ctrl+C** to stop both services.

### Configure member accounts (required)

Accounts use Supabase Auth and Postgres. Registration asks for a display name, unique username, email, password, optional profile photo, and optional About Me. When email confirmation is disabled, successful registration signs the user in and opens MY COMEBACK immediately. When confirmation is enabled, opening the email confirmation link creates the session and opens the platform; the user can sign in with username and password if needed. The sign-in API performs the username-to-email lookup on the server and never returns the stored email as a lookup result.

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/migrations/20261203000000_create_member_profiles.sql`](./supabase/migrations/20261203000000_create_member_profiles.sql).
3. In Supabase Auth settings, enable email confirmations and configure the local and production Site URL / redirect URLs.
4. Copy the project URL, anon/public key, and service-role key into `.env`:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_ANON_KEY=your-public-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-private-service-role-key
   ```

5. Restart the dev server. For Vercel, set the two `VITE_` variables for the build and all three `SUPABASE_` variables for the serverless function at runtime, then redeploy.

The service-role key is highly privileged: keep it in server-only environment settings, never use a `VITE_` prefix, and never commit it. The SQL migration restricts profile rows to their owner; the backend uses its private service role only to map a username for sign-in. Profile photos are resized in the browser and saved with the member profile. Without valid Supabase configuration and the migration, sign-in and registration are unavailable.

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
- **Accounts:** Register a display name, unique username, email, password, profile photo, and About Me; verify email and sign in using username and password.
- **Profile:** Edit the display name and introduction, choose a profile photo from your device, and see your recent posts and reposts. Name, About Me, and profile photo sync to the signed-in Supabase account.
- **Journal:** Write private reflections in the current page session.
- **Growth:** Set personal intentions and review suggested activities.
- **Support:** Review the support and safety information. Location-specific support contacts are not configured.
- **Community feed:** Create text or photo posts, react, comment, repost, and remove your own posts. Search finds community posts and learning topics. Profile photos and feed data are stored in this browser's local storage.

The layout adapts to different screen sizes. Account features require a configured Supabase project. When the optional Psychology AI service is configured, each Psychology question is sent to the backend and then to OpenAI. Companion messages and replies are handled locally in the browser and are not sent to an AI provider. Chat history is held in page memory only and is not stored in an app database.

The Psychology journey is a front-end demonstration, not a clinical service. Its sample activities and lessons have not been professionally reviewed, and the app has no psychologist directory, appointments, assigned professionals, clinical support plans, or administrator content review. Support-plan entries are personal notes only, not clinician recommendations. Journey entries persist in browser local storage without encryption; anyone with access to that browser profile may be able to view them. Journey and community data are separated by signed-in user on each browser but do not sync across devices. Avoid entering sensitive information and use the in-app clear-data control when needed. This demo is not ready for public use by minors.

## Data and privacy

Supabase stores account email, username, display name, About Me, and the profile photo. Profile rows are protected by row-level security so members can read and update only their own profile. The server uses a private service-role key for username sign-in; protect it as a secret. The Supabase Auth session is stored by the Supabase browser client. Community posts, attached photos, reactions, and comments are saved in per-account local storage and do not sync or reach other people. Images are resized in the browser. Local storage has limited capacity. Journal entries, goals, check-ins, and chat history remain in page memory. Psychology journey interests, activity records, personal wins, support-plan notes, and weekly reflections are saved in per-account local storage without encryption; they are not sent to a psychologist or AI provider. Clearing browser storage removes local feed data; the Psychology page has a separate journey-data control. Companion messages stay in the browser. Psychology questions leave the browser only when the optional AI service is configured and are processed under the API account's applicable data controls and terms. The server does not intentionally log message contents.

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

Set `NODE_ENV=production`, `OPENAI_API_KEY`, and (if needed) `PORT` in the hosting provider's private environment settings. The frontend and API are intended to share one origin. For local frontend preview only, use `npm run preview`; it does not proxy to the API.

Run the backend tests with:

```sh
npm test
```

## Backend boundaries

- `POST /api/companion/chat` accepts one of the supported companion styles and a short conversation history. It has a supportive-reflection system prompt, request validation, a response limit, and a basic emergency-language response.
- `POST /api/psychology/ask` accepts only a topic and one educational question. It has a separate education-only system prompt and does not receive companion conversation history.
- `GET /api/health` reports whether a server-side API key is configured; it never returns the key.
- AI endpoints are limited to 10 requests per IP per minute, requests have small body limits, and production responses include security headers.

These are baseline engineering safeguards, not a complete safety or security review. There is no user authentication, age verification, human moderation, durable consent record, per-user quota, abuse monitoring, parental-consent flow, or clinical oversight. Since the intended audience includes teenagers, do **not** make this publicly available to minors until a qualified privacy, legal, child-safety, clinical, and security review has defined and implemented the required protections. IP-based limits alone are not suitable cost controls for a public service.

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
  AccountGate.tsx        Registration, sign-in, and session loading
  auth.ts                Supabase client and account profile operations
  env.d.ts               Frontend environment-variable types
  PsychologyJourney.tsx  Psychology dashboard and local journey activities
  main.tsx               React entry point
  styles.css             Responsive styles
server/
  app.js                 Express API and production static hosting
  auth.js                Rate-limited username sign-in proxy
  ai.js                  Separate companion and psychology endpoints/prompts
  index.js               Server startup and private environment loading
api/
  auth/login.js           Vercel serverless username sign-in endpoint
supabase/
  migrations/             Account profile table, trigger, and row-level security
tests/
  auth.test.js            Username sign-in and privacy boundary tests
  server.test.js         API boundary and safety behavior tests
vite.config.ts           Development API proxy
index.html               HTML document and page metadata
package.json             Scripts and dependencies
.env.example             Safe environment-variable template
```

## Video attribution

`public/videos/gentle-growth.mp4` is the flower video from the MDN interactive examples CC0 video collection: [interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4).

## Before using this as a real service

This project now has a working backend integration when a valid server-side OpenAI key is configured, but it is still a prototype. It does not include authentication, secure accounts, shared community features, a mobile app, verified professional listings, appointments, or professionally reviewed learning materials. Before any public launch—especially for teenagers—add the appropriate age and guardian-consent process, reviewed privacy and data-retention practices, independent security and safeguarding review, human moderation and support escalation, production-grade abuse and cost controls, and professionally reviewed content. Do not present either AI feature as clinical care.
