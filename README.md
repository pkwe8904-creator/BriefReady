# BriefReady — Round 2 MVP
## Run locally
1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Put your OpenAI API key in `.env.local`.
5. Run `npm run dev` and open http://localhost:3000.

Never commit `.env.local` or put the API key in client-side code. Use anonymised test requests. This MVP does not store requests in a database.