# Movie Night Matcher

Swipe through movies with friends until everyone matches on something to watch. Create screening rooms, vote together in real time, and see where each movie is streaming.

**Tech:** React 19, TypeScript, Vite, TMDB API, Firebase Firestore & Anonymous Auth.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

> **Works immediately with zero config!** When API keys aren't provided, Movie Night Matcher runs in **Demo Mode** with 28 curated movies, bespoke editorial poster artwork, streaming provider data, and **BroadcastChannel** real-time sync across browser tabs. You can also click **Add Demo Friend** inside a room to test unanimous matching solo.

## Connecting Live TMDB API + Firebase

Copy `.env.example` to `.env` (or paste your keys directly inside the app's **Demo Mode / Settings** modal):

```env
VITE_TMDB_API_KEY=your_tmdb_v3_key_or_read_access_token
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

### TMDB Setup
1. Sign in at [themoviedb.org](https://www.themoviedb.org/settings/api) and create a free Developer API key.
2. Paste either the v3 API key or the Read Access Token into `VITE_TMDB_API_KEY`.
3. Streaming availability ("Where to Watch") uses TMDB's Watch Providers endpoint (powered by JustWatch).

### Firebase Setup
1. Create a project at [console.firebase.google.com](https://console.firebase.google.com/).
2. Enable **Firestore Database**.
3. Enable **Authentication → Anonymous** sign-in.
4. Deploy the included `firestore.rules`.
5. Register a Web App and copy its config into `.env`.

## Controls

- **Drag / Swipe** cards right (**Watch**), left (**Pass**), or up (**Tonight! / Super Vote**).
- **Keyboard shortcuts:** `←` / `A` Pass • `→` / `D` Watch • `↑` / `W` Tonight! • `Z` Undo • `I` Details & Streaming.
