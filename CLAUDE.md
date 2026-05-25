# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**PJ Games** is an all-in-one offline/online puzzle & casual games app. Built with React 19 + Vite + TypeScript, packaged as Android APK via Capacitor. Firebase Firestore handles leaderboard and user sync. Three games (Chess, Ludo, Snake & Ladder) use Phaser 4 for canvas rendering.

## Tech Stack

- React 19.2 + Vite 8 + TypeScript 6
- Tailwind CSS 4 (via `@tailwindcss/vite` plugin, imported in `index.css`)
- Zustand 5 (state management, localStorage persist)
- React Router v7 (HashRouter — required for Capacitor `file://` protocol)
- Phaser 4.1 (Chess, Ludo, Snake & Ladder games)
- Firebase v12 (Firestore — leaderboard + user sync)
- Capacitor v8 (Android/iOS packaging)
- Java 21 required for Gradle build (`C:\Program Files\Microsoft\jdk-21.0.11.10-hotspot`)

## Build Commands

All commands run from `ps-games/`:

```bash
npm run dev          # dev server at localhost:5173
npm run build        # TypeScript compile + Vite bundle → dist/
npm run lint         # ESLint check (flat config format)
npm run preview      # preview production build locally
npx cap sync android # sync dist/ to Android project
```

**Full APK build:** double-click `build-apk.bat` in the repo root.
APK output: `ps-games\android\app\build\outputs\apk\debug\app-debug.apk`

There is no test framework configured.

## App Routes

Defined in `src/App.tsx` using `HashRouter`. Routes registered in App.tsx:

```
/splash              SplashScreen       (animated intro, auto-advances)
/login               LoginScreen        (avatar + name; generates deviceId)
/dashboard           DashboardScreen    (game cards; pays ENTRY_COST to enter)
/leaderboard         LeaderboardScreen
/play/mahjong        MahjongScreen
/play/arrowpuzzle    ArrowPuzzleScreen
/play/sudoku/:variant  SudokuScreen     (variant = mini | full)
/play/bubbleshooter  BubbleShooterScreen
/play/screwnuts      ScrewNutsScreen
```

Additional screens exist in `src/screens/` (chess, ludo, snakeladder, store, profile, settings, rewards, notifications, tournaments, game-details, games-library, difficulty, select-mode, result) but routes must be added to `App.tsx` to activate them.

## State Management

Three Zustand stores, all in `src/store/`:

| Store | localStorage key | Tracks |
|---|---|---|
| `userStore.ts` | `pj_user` | deviceId, name, avatar, coins, gems, soundOn, musicOn |
| `playerStore.ts` | `pj-games-player` | level (default 24), XP, matches, wins, dailyStreak |
| `gameStore.ts` | — | activeGame (not persisted) |

**Coin flow** (`src/utils/economy.ts`):
- Entry cost: 100 coins / 3 gems per game (`payEntry` is atomic — returns false if insufficient)
- Win reward: 200 coins / 6 gems; with ad watch: 500 coins / 15 gems
- First login bonus: 1000 coins + 200 gems

**Level system** (`src/utils/levelSystem.ts`): 5 tiers (Easy → Master), 25 levels each, infinite at Master. Each tier has a Hindi name and colour used in `TierBar` and `GameHeader`.

**Sound engine** (`src/utils/sounds.ts`): `SoundEngine` class uses Web Audio API synthesis — no audio files. Reads `userStore.musicOn` / `userStore.soundOn` to gate playback.

## Key Files

| File | Purpose |
|---|---|
| `src/App.tsx` | Route definitions |
| `src/store/userStore.ts` | User profile + coins/gems + Firebase sync trigger |
| `src/store/playerStore.ts` | XP / level progression |
| `src/firebase/config.ts` | Firebase config — **fill in your keys here** |
| `src/firebase/userService.ts` | `syncUser` / `fetchUser` (Firestore) |
| `src/firebase/leaderboardService.ts` | `submitScore` / `getTopScores` |
| `src/utils/economy.ts` | All coin/gem constants and entry logic |
| `src/utils/levelSystem.ts` | Tier definitions, XP thresholds, difficulty factor |
| `src/utils/sounds.ts` | SoundEngine (Web Audio synthesis) |

## Phaser Games

Chess, Ludo, and Snake & Ladder use Phaser 4 mounted inside a React wrapper screen. Each lives in its own folder under `src/games/`:

- `chess/` — `ChessScreen.tsx` wraps a Phaser scene; `logic/ChessEngine.ts` + `ChessAI.ts` handle state
- `ludo/` — `LudoGame.ts` factory creates the Phaser instance; `logic/`, `objects/`, `scenes/` sub-folders
- `snakeladder/` — similar structure

When editing these, keep React lifecycle (mount/unmount) in sync with `game.destroy()` to avoid canvas leaks.

## Firebase Setup

1. [console.firebase.google.com](https://console.firebase.google.com) → Create project → Add Web App → copy config
2. Paste into `src/firebase/config.ts`
3. Enable Firestore Database (test mode initially)

Firebase calls are wrapped in try/catch — failures are silent so the app works fully offline.

## Firestore Schema

```
users/{deviceId}                         → name, avatar, coins, gems, createdAt, lastSeen
leaderboard/{gameId}/scores/{deviceId}   → name, avatar, score, updatedAt
```

## Styling Conventions

- Dark purple/blue base theme (`#0a0a1a`), 480px max-width container
- Most component styles are inline React style objects, not Tailwind classes
- Tailwind is used for utility overrides; custom keyframe animations are defined in `src/index.css`
- `viewport-fit: cover` is set in `index.html` for notch/island devices

## Android IDs

- App ID: `com.pjgames.app`
- App Name: `PJ Games`
- Min SDK: 22 · Target SDK: 35
