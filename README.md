# MY COMEBACK

**Your story. Your growth. Your comeback.**

A responsive web prototype for an emotional-wellness, learning, and personal-growth experience. Its social-style feed supports creating posts, reactions, and comments saved in the current browser.

## Run locally

Requirements: Node.js 20+ and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with `npm run build`.

## Prototype features

- Responsive dashboard with a daily mood check-in and optional note.
- Optional daily activity checklist and personal progress summary.
- Searchable learning library with demonstration lesson cards.
- Private-in-this-session journal and personal intentions.
- Feminine rose-and-lilac visual theme and social-style community feed.
- Posts, reactions, and comments saved locally in the current browser; they are not shared with other users.
- Selectable big-sister, caring-mom, and best-friend conversation styles with clearly labeled scripted demo replies (no ChatGPT connection).
- Short, silent inspirational nature clips with native playback controls and motivational captions.
- Support and safety page that does not invent emergency contact details.

## Important limitations

This is a **front-end demonstration**, not a shared production platform. It has no authentication, backend, database, secure storage, mobile application, verified professional directory, appointment system, or production-ready learning content. Community posts are stored in browser local storage on this device only; other users cannot see them. Journal entries, goals, and demo messages are held only in the current browser session. The companion styles use scripted replies; ChatGPT is not connected. Do not enter real, sensitive, or identifying information.

To connect ChatGPT, add a server-side API endpoint and store the API key as a server environment secret; never expose it in browser code. Shared posting and messaging also require a backend, authentication, and a database. Clinical services, external AI processing, and access for teenage users must remain disabled until the required legal, professional, privacy, and safeguarding reviews are complete. No emergency contact has been configured; users in immediate danger should contact local emergency services or a trusted person.

## Stack

React, TypeScript, Vite, and Lucide icons. The visual identity uses the MY COMEBACK palette and typography; it does not use Facebook marks or assets.

## Video asset

`public/videos/gentle-growth.mp4` is the flower video from the MDN interactive examples CC0 video collection: https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4. It is reused with several short inspirational captions in the prototype.
