# NVD Hub

Laptop-first student workspace for Northern Valley Regional High School at Demarest with real-time cross-device sync via Firebase Authentication (Google Sign-In) and Cloud Firestore.

## Features
- **Sign-In & Grade Onboarding:** Students sign in with Google, then pick their graduating class year (`'27` Senior, `'28` Junior, `'29` Sophomore, `'30` Freshman), club flair, and avatar color.
- **Grade-First Classmates View:** The sidebar defaults to **My Grade** and lets students toggle to **All Grades**. The **Classmates by Grade** directory filters and searches students by grade, club, status, or vibe check with one-click 1:1 DMs.
- **Real-Time Cross-Device Sync:** Class channels, disappearing snaps, doodles, flipbooks, memes, whisper notes, 1:1 DMs, SOS HW votes, daily polls, Unit Lunch Radar, Library Seat Map pins, private homework checklists, and arcade scores sync via Firestore.
- **Preview Mode:** Click **Explore with sample classmates** on the sign-in screen (or visit `/?autostart=1`) to browse the workspace locally without signing in.

## Running Locally
```bash
npm install
npm run dev
```

## Deploying from GitHub (Important for Multi-Device Sign-In)
The repo works out of the box with the bundled `firebase-applet-config.json` (Firebase client config keys are public identifiers; access is enforced by `firestore.rules`).

To make Google Sign-In work from your deployed domain (GitHub Pages, Vercel, Netlify, etc.):
1. Deploy the built app (`npm run build` → `dist/`).
2. Open **Firebase Console → Authentication → Settings → Authorized domains**.
3. Add your deployed domain (for example, `your-username.github.io` or `your-app.vercel.app`).
4. Optional: if you fork this repo onto **your own Firebase project**, copy `.env.example` to `.env`, set the `VITE_FIREBASE_*` variables, enable **Google** under Authentication → Sign-in method, create a Firestore database, and deploy `firestore.rules`.

## Security Notes
Before sharing broadly, review and harden `firestore.rules` (for example, restricting sign-ins to verified `@nvnet.org` emails if limiting access strictly to Demarest students).
