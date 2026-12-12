# Trady AI Mentor

Trady is a responsive learning app with two workspaces:

- **Study Zone** offers an AI-ready study chat, quick prompts for homework help, step-by-step explanations and exam prep, plus a weekly progress view.
- **Trade Desk** offers an illustrative price chart, chart-pattern cheat sheets and an educational market mentor. It is a learning experience, not a trading platform or financial advice.

## Run locally

Requires Node.js 20.6 or newer. Copy `.env.example` to `.env`, add your provider API key, then start the app:

```sh
cp .env.example .env
npm start
```

Open [http://localhost:3000](http://localhost:3000). Without an API key the chat uses local educational fallback replies. The browser only calls `/api/mentor`; the server reads `AI_API_KEY`, `AI_API_URL`, and `AI_MODEL` from the environment, so provider credentials are not exposed in client code.

The interface uses Tailwind CSS from its CDN, with local CSS for the responsive layout and theme.
