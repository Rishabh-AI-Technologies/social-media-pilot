# Social Media Pilot

All-in-one AI-powered social media management, content creation, photo-to-video studio, unified inbox, analytics, growth intelligence, and monetization platform for **Instagram**, **Facebook Pages**, **WhatsApp Business**, **LinkedIn**, and **X (Twitter)**.

## Architecture
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend**: Express (`server.ts`) with Vite dev middleware and production static serving
- **Database**: Cloud SQL (**PostgreSQL**) with **Drizzle ORM** (`src/db/schema.ts`)
- **Authentication**: Firebase Authentication (Google Sign-In) verified server-side via `firebase-admin`
- **AI Engine**: Server-side `@google/genai` SDK (`gemini-4-hydrogen`) via `ai.interactions.create()`

## Key Modules
1. **Dashboard**: Connected accounts, follower growth, impressions, reach, engagement rate, video watch time, scheduled/published counts, and Growth Intelligence action cards.
2. **Accounts**: OAuth-based connection workflows (never storing account passwords), granular publishing/inbox/analytics permissions, token reconnect/disconnect, and the official Platform API Capability Matrix.
3. **Content Studio & Image Studio**: Multi-platform AI copywriter (captions, hashtags, CTAs, grammar, shorten/expand, translations), live per-platform previews, HTML5 Canvas Image & Brand Template Designer (`1:1`, `4:5`, `9:16`, `16:9`), and Media Asset Library.
4. **Video Studio & Audio Discovery**: Photo-to-Video Reel builder with pan/zoom transitions, AI opening hooks, subtitles, voiceover script & playback, WebM video export, and licensed audio filtering.
5. **Calendar & Smart Scheduler**: Month, 7-day week, and publishing queue views with drag-and-drop rescheduling, approval, and retry handling.
6. **Unified Inbox**: Multi-channel thread list, AI message classification/summarization/translation, 3-tone reply drafts, and manual-only safeguards where platform APIs restrict direct sending.
7. **Growth & Trends**: Daily AI Growth Intelligence engine, Trend & Hashtag Explorer, follower acquisition charts, and manual community discovery.
8. **Competitors**: Public profile watchlist and cadence/engagement comparison charts (estimates clearly labeled).
9. **Analytics & Reports**: Platform/account/date filtering, Reactions & Profile Interaction Summary charts, CSV export, and printable PDF reports.
10. **Monetization**: Brand Partnership CRM (`New Opportunity → Paid`), Affiliate UTM link generator, and Revenue/Expense ledger.
11. **Settings**: Brand voice, timezone, language, publishing consent controls, JSON data export, and security audit log.

## Environment Variables
- `GEMINI_API_KEY`: Server-side Gemini API key.
- `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`: Cloud SQL PostgreSQL connection parameters injected by AI Studio.
- `APP_URL`: Hosted application URL.

## Scripts
- `npm run dev`: Starts Express + Vite server on port `3000`
- `npm run build`: Builds production client bundle into `dist/`
- `npm start`: Runs production Express server (`tsx server.ts`)
- `npm run lint`: Type-checks TypeScript (`tsc --noEmit`)
