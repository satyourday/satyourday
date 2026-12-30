# Vault by Satyourday

Private visual reference library (Behance Studio White × `MOTION.md`) for saving, organizing, and downloading photography, video, motion, and graphic design references.

## Features
- **Hotlink-first Link Saving:** Paste any website URL or direct media link (`.jpg`, `.png`, `.gif`, `.mp4`) via `+ Add` or `Cmd/Ctrl + V` anywhere on the page. Automatically fetches preview media, title, and source domain.
- **Local Upload:** Drag-and-drop or upload images/videos directly (saved to `public/uploads/` in Local Preview Mode, or Supabase Storage in production).
- **1-Click Proxy Download:** Downloads hotlinked media through `/api/download` so remote CORS restrictions never block you.
- **Behance-style Masonry Waterfall:** True aspect ratios, column density slider (2–6 cols), muted hover autoplay for videos, and crisp hover actions.
- **Organization:** Categories (`Photo`, `Video`, `Motion`, `Graphic Design`), **Boards**, `#tags`, notes, and instant search.
- **Full Private Access:** Locked with Google Sign-In (Supabase Auth) restricted to `ALLOWED_USER_EMAIL`.

---

## 1. Run Locally (Local Preview Mode)

No Supabase keys are required to test right away. The app automatically creates `data/local-vault.json` seeded with the media copied into `public/seed/` (from `references/` and `icons/`).

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## 2. Connect Supabase + Google OAuth (Production)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. Go to **Authentication → Providers → Google**, enable it, and add your Google OAuth Client ID & Secret.
4. Go to **Authentication → URL Configuration** and add:
   - Site URL: `https://your-vercel-domain.vercel.app`
   - Redirect URL: `https://your-vercel-domain.vercel.app/auth/callback`
5. Copy `.env.example` to `.env.local` (for local auth testing) or add these variables in **Vercel → Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ALLOWED_USER_EMAIL` (your exact Google email)
   - `SUPABASE_STORAGE_BUCKET` (`vault-media`)

## 3. Deploy to Vercel

1. Push this repo to GitHub.
2. Import it in [vercel.com](https://vercel.com), add the environment variables above, and deploy.
