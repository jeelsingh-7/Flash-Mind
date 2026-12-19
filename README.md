# Flash Mind — Memory Game

**Flash Mind** is a browser-based Simon Says–style memory game built with vanilla **HTML**, **CSS**, and **JavaScript** (no frameworks or external dependencies). Watch the sequence of glowing colour pads, repeat it from memory, unlock achievements, and climb the local Top 10 leaderboard.

---

## Features

- **Two Game Modes:** Classic and Time Challenge (with a countdown bar and time bonus).
- **Three Difficulty Levels:** Easy, Medium, and Hard (affecting flash duration, playback speed, timer allowance, and score multiplier).
- **Four Switchable Themes:** Neon (default), Classic, Dark, and Galaxy.
- **Synthesized Audio:** Unique tones per colour generated with the **Web Audio API** (no audio files required), plus a mute/unmute toggle.
- **Keyboard & Touch Support:** Click/tap pads or press keys `1`–`4`, press `P` to pause/resume, and press any key to start.
- **Auto-Pause:** Automatically pauses if you switch browser tabs (`visibilitychange`).
- **Top 10 Leaderboard:** Tracks score, level cleared, difficulty, mode, and date.
- **Achievement Badges:** 4 unlockable badges with toast notifications.
- **Persistent Progress:** Saves high score, leaderboard, badges, theme, sound, difficulty, and mode in `localStorage`.
- **Responsive & Accessible:** Adapts to desktop, tablet, and mobile screens; includes ARIA labels, `aria-pressed` states, `:focus-visible` outlines, `.sr-only` labels, and `prefers-reduced-motion` support.

---

## Project Structure

```text
Simon Game(js)/
├── index.html   # Page markup, screens, pause overlay, toast container (171 lines)
├── style.css    # Themes, layout, glassmorphism UI, animations, responsive rules (1,028 lines)
├── app.js       # Game logic, Web Audio tones, timer, persistence, events (762 lines)
└── README.md    # Documentation and code walkthrough
```

---

## How to Run

1. Download or clone this folder.
2. Open `index.html` directly in any modern web browser (no build step or server required).

> **Note:** On some browsers, Web Audio sound unlocks after your first user interaction (click or keypress).

---

## How to Play & Controls

1. Choose a **Difficulty** (`Easy`, `Medium`, `Hard`) and **Game Mode** (`Classic`, `Time Challenge`).
2. Click **START GAME** (or press any single character key / `Enter` on the Home or Game Over screen).
3. Watch the colours flash in sequence (each level adds one new random colour).
4. Repeat the exact sequence using clicks/taps or number keys:

| Key | Pad Colour | Sound Wave | Frequency |
| --- | ---------- | ---------- | --------- |
| `1` | Red        | `sine`     | `330 Hz`  |
| `2` | Yellow     | `triangle` | `262 Hz`  |
| `3` | Green      | `square`   | `392 Hz`  |
| `4` | Purple     | `sawtooth` | `440 Hz`  |

| Action         | Control                    |
| -------------- | -------------------------- |
| Pause / Resume | `P` key or **Pause** button |
| Start / Replay | `Enter`, any letter/number key (when no button/dropdown is focused), or **Start / Play Again** |
| Switch Theme   | Top-right theme dropdown   |
| Toggle Sound   | Top-right `🔊` / `🔇` button |

One wrong press ends the game. In **Time Challenge**, letting the timer hit `0.0s` also ends the game.

---

## Difficulty, Scoring & Achievements

### Difficulty Settings

| Difficulty | Flash Time | Initial Gap* | Time Base | Time / Level | Score Multiplier |
| ---------- | ---------- | ------------ | --------- | ------------ | ---------------- |
| Easy       | `450 ms`   | `850 ms`     | `8 s`     | `+2 s`       | `1×`             |
| Medium     | `350 ms`   | `650 ms`     | `6 s`     | `+1.5 s`     | `1.5×`           |
| Hard       | `250 ms`   | `450 ms`     | `4 s`     | `+1 s`       | `2×`             |

\* *Gap shortens by `8 ms` per level, down to a minimum of `250 ms`.*

### Time Challenge Timer

$$\text{Time Allowed} = \text{baseTime} + (\text{level} \times \text{extraTime})$$

When remaining time drops to `3.0s` or less, the timer text turns red and bold.

### Scoring Formula

- **Level Cleared:** $\text{round}(10 \times \text{level} \times \text{multiplier})$
- **Time Challenge Bonus:** $+\,\lceil \text{timeLeft} \rceil \times 2$

### Achievement Badges

| Badge             | Icon | Requirement                              |
| ----------------- | ---- | ---------------------------------------- |
| Beginner          | 🌱   | Clear level 3                            |
| Memory Master     | 🧠   | Clear level 8                            |
| Genius            | 👑   | Clear level 15                           |
| Time Warrior      | ⏱️   | Clear level 6 in **Time Challenge** mode |

---

## Saved Data (`localStorage`)

All data is stored locally in the browser under the `flashmind_` prefix:

| Key                       | Purpose                                    |
| ------------------------- | ------------------------------------------ |
| `flashmind_high`          | Highest score achieved                     |
| `flashmind_leaderboard`   | Top 10 run objects (`score`, `level`, `difficulty`, `mode`, `date`) |
| `flashmind_badges`        | Array of unlocked badge IDs                |
| `flashmind_theme`         | Selected theme (`neon`, `classic`, `dark`, `galaxy`) |
| `flashmind_sound`         | Sound enabled boolean                      |
| `flashmind_difficulty`    | Selected difficulty (`easy`, `medium`, `hard`) |
| `flashmind_mode`          | Selected mode (`classic`, `time`)          |

---

## File-by-File Explanation

### 1. `index.html` (171 lines) — Structure & UI Markup

`index.html` defines the semantic structure, all three game screens, the pause overlay, and the hooks that `style.css` and `app.js` connect to.

- **Document Head (`<head>`, lines 4–11):** Sets UTF-8 encoding, mobile viewport, SEO description, page title (`Flash Mind | Memory Game`), and links `./style.css`. The root `<html>` tag starts with `data-theme="neon"`.
- **Ambient Background & Header (lines 14–34):**
  - `.bg-orbs` renders three decorative glowing spheres (`aria-hidden="true"`).
  - `.topbar` holds the **Flash Mind** brand logo (4 coloured mini-squares in `.brand-dots`), the theme dropdown (`#themeSelect` with options `classic`, `neon`, `dark`, `galaxy`), and the sound toggle button (`#soundBtn`).
- **Main App Container (`<main class="app">`, lines 36–152):** Uses three `<section class="screen">` views; only the one with the `.active` class is displayed:
  1. **Home Screen (`#homeScreen`, lines 39–88):**
     - Hero `.panel` with title, blinking hint (`#homeHint`), intro copy, difficulty chip group (`#diffChips` using `data-diff`), game mode chip group (`#modeChips` using `data-mode`), and `#startBtn`.
     - `.info-grid` with three cards: **How to play** instructions, **Top 10 leaderboard** (`#leaderboard`, populated by JS), and **Achievements** (`#badges`, populated by JS).
  2. **Game Screen (`#gameScreen`, lines 91–132):**
     - `.stats` dashboard showing Level (`#levelVal`), Score (`#scoreVal`), Highest score (`#highVal`), and Mode (`#modeVal`).
     - `.progress-wrap` containing status text (`#statusText`), step counter (`#progressText`), progress bar (`#progressFill`), and the optional Time Challenge timer (`#timerWrap`, `#timerText`, `#timerFill`, hidden by default).
     - `.pad` (starts with `.locked`) containing the 4 colour buttons (`#red`, `#yellow`, `#green`, `#purple`) labelled `1`–`4`.
     - `.controls` with Pause (`#pauseBtn`) and Quit to home (`#quitBtn`).
  3. **Game Over Screen (`#overScreen`, lines 135–151):** Shows the loss reason (`#overReason`), conditional new high score banner (`#newHigh`), summary stats (`#finalScore`, `#finalHigh`, `#finalLevel`), leaderboard rank message (`#rankText`), and **Play Again** (`#againBtn`) / **Back to Home** (`#homeBtn`) buttons.
- **Pause Overlay & Toasts (lines 154–166):**
  - `#pauseOverlay` is a modal-style overlay (`hidden` by default) with **Resume** (`#resumeBtn`) and **Quit to home** (`#pauseQuitBtn`).
  - `#toasts` is an `aria-live="polite"` container where JS injects temporary notification banners.
- **Script Import (line 168):** Loads `./app.js` at the end of `<body>` so all DOM elements exist when the script initializes.

---

### 2. `style.css` (1,028 lines) — Visual Design, Themes & Animations

`style.css` is organized into 10 clearly commented sections:

1. **Themes (lines 9–76):** Defines CSS custom properties (`--bg`, `--panel`, `--border`, `--text`, `--muted`, `--red`, `--yellow`, `--green`, `--purple`, `--accent`, `--glow`, `--orb`, `--btn-text`).
   - `:root` holds the default **Neon** palette.
   - `[data-theme="classic"]`, `[data-theme="dark"]`, and `[data-theme="galaxy"]` override only those variables, instantly restyling the entire UI when JavaScript updates `data-theme` on `<html>`.
2. **Basics (lines 79–194):** Box-sizing/margin reset, base typography (`"Segoe UI", Arial, sans-serif`), galaxy starfield background gradient, button/select normalization, `:focus-visible` outlines, `.sr-only` accessibility helper, `[hidden]` enforcement, drifting `.bg-orbs` background blobs, and end-of-game `body.shake` / `body.flash-red` effects.
3. **Top Bar (lines 197–288):** Responsive flex header (`max-width: 1100px`), 2×2 `.brand-dots` logo grid, styled theme `<select>`, sound `.icon-btn`, and main `.app` container padding.
4. **Screens (lines 291–310):** Hides `.screen` by default, reveals `.screen.active` with a slide-in animation (`screenIn`), and defines the reusable frosted-glass `.panel` card (`backdrop-filter: blur(12px)`).
5. **Home Screen (lines 313–541):**
   - Animated rainbow gradient `h1` (`background-clip: text`), blinking subtitle, and pill-shaped `.chip` toggles styled via `[aria-pressed="true"]`.
   - Glowing `.start-btn` CTA and secondary `.ghost-btn`.
   - 3-column `.info-grid` with a CSS-counter–numbered leaderboard (`.board`, gold ranks for top 3) and `.badges` cards that transition from grayscale/faded to bright gold-bordered when `.unlocked` is added.
6. **Game Screen (lines 544–714):**
   - 4-column `.stats` dashboard with floating emoji icons and `.bump` pop animation on number updates.
   - `.bar` / `.bar-fill` for pattern progress and countdown timer, plus `.timer.low` red warning styling.
   - Responsive 2×2 `.pad` grid using `--size: min(42vw, 210px)`.
   - Per-colour `.btn` styling via a local `--c` variable, `.pad:not(.locked)` hover/active states, `.btn.flash` for computer playback, and `.btn.userFlash` (gold border) for player presses.
7. **Game Over & Pause (lines 717–812):** Centered `.over-card` (`popIn` entrance, flickering red title, `.new-high` gold badge, 3-column `.over-stats`) and fixed blurred `.overlay` for `#pauseOverlay`.
8. **Messages / Toasts (lines 815–852):** Fixed top-center `.toasts` stack with colour-coded variants (`.good`, `.bad`, `.gold`) that auto-animate in and out over 3 seconds (`toastIn`, `toastOut`).
9. **Animations (lines 855–980):** 14 `@keyframes` rules: `screenIn`, `rainbow`, `blink`, `glowPulse`, `drift`, `floaty`, `bump`, `popIn`, `flicker`, `shake`, `fadeOut`, `fadeIn`, `toastIn`, and `toastOut`.
10. **Responsive & Accessibility (lines 983–1028):**
    - `<= 900px` (tablet): `.info-grid` collapses to 1 column; `.stats` becomes 2 columns.
    - `<= 480px` (mobile): tighter padding, full-width `.start-btn`, 1-column `.over-stats`, smaller pad gap.
    - `prefers-reduced-motion: reduce`: disables animations and transitions for users who prefer reduced motion.

---

### 3. `app.js` (762 lines) — Game Logic & Interactivity

`app.js` is structured into 13 sequential, beginner-friendly sections:

1. **Basic Data (lines 5–33):** Defines `colors`, the `difficulties` configuration object (flash durations, gaps, timer rules, score multipliers), the `sounds` pitch/waveform map, and `badgeList` metadata.
2. **Game Variables (lines 35–56):** Tracks `gameState` (`"home"`, `"playing"`, `"paused"`, `"over"`), `difficulty`, `mode`, `gameSeq` (computer pattern), `userSeq` (player input), `level`, `score`, `canClick`, `wasWaitingForPlayer`, `sequenceId` (used to safely cancel overlapping sequence timeouts), timer handles, `soundOn`, and `audioContext`.
3. **DOM Element References (lines 58–90):** Queries and caches every interactive element, stat display, bar, list, and overlay once at startup.
4. **Saving & Loading (lines 92–109):** `saveData(name, value)` and `loadData(name, defaultValue)` wrap `localStorage` with the `flashmind_` prefix, JSON serialization, and `try/catch` error handling.
5. **Small Helper Functions (lines 111–223):**
   - `showMessage()` creates and auto-removes toast notifications after 3 seconds.
   - `playSound()` / `playColorSound()` synthesize tones on the fly using `AudioContext`, an `OscillatorNode`, and an exponentially decaying `GainNode`.
   - `showScreen()` switches the active view and resets scroll to top.
   - `lockButtons()`, `flashButton()`, and `popNumber()` (using `void element.offsetWidth` to restart CSS animations) handle visual feedback.
   - `updateDashboard()` and `updateProgress()` keep stats and the progress bar synced.
6. **Timer (lines 225–259):** `startTimer()`, `stopTimer()`, and `showTimer()` drive the Time Challenge countdown every `100 ms`, updating the bar width, adding `.low` at `<= 3s`, and triggering `gameOver("time")` at `0`.
7. **Main Game Flow (lines 261–459):**
   - `startGame()` resets state, cancels lingering timers, shows/hides the timer, and schedules `levelUp()` after `900 ms`.
   - `levelUp()` clears `userSeq`, increments `level`, appends a random colour to `gameSeq`, and calls `playSequence()`.
   - `playSequence()` increments `sequenceId` and recursively schedules `showNext()`. Checking `myId != sequenceId` ensures pausing, quitting, or losing immediately stops any queued flashes. Once all colours finish, it unlocks the pads and starts the timer in Time Challenge mode.
   - `buttonPressed()` records player input and calls `checkAnswer()`, which triggers `gameOver("wrong")` on mismatch or `levelCompleted()` when the full pattern is matched.
   - `levelCompleted()` calculates points (plus time bonus), plays a `523 Hz` chime, checks badges, and schedules the next level after `1100 ms`.
   - `gameOver(reason)` halts timers/sequences, plays a low `130 Hz` sawtooth sound, saves new high score, records leaderboard rank, triggers screen shake + red flash, populates the Game Over card, and switches to `#overScreen` after `650 ms`.
8. **Pause, Resume & Home (lines 461–505):** `pauseGame()` remembers whether it was the player's turn (`wasWaitingForPlayer`), cancels active playback/timers, and shows `#pauseOverlay`. `resumeGame()` restores the player's turn (with timer), advances the level if already finished, or replays the pattern. `goHome()` stops gameplay and refreshes leaderboard/badges on `#homeScreen`.
9. **Leaderboard (lines 507–563):** `addToLeaderboard()` appends the run, sorts descending by score, slices to the top 10, saves to `localStorage`, and returns the player's 0-based rank (or `-1`). `showLeaderboard()` renders the list or an empty-state message.
10. **Achievement Badges (lines 565–621):** `checkBadges()` evaluates thresholds (`level >= 3`, `8`, `15`, and `>= 6` in Time Challenge). `unlockBadge()` prevents duplicates and shows a gold toast. `showBadges()` renders locked vs `.unlocked` badges.
11. **Theme, Sound & Choice Controls (lines 623–653):** `setTheme()` updates `data-theme`, dropdown value, and storage. `updateSoundButton()` syncs the icon and `aria-pressed`. `showChoices()` highlights the active difficulty and mode chips.
12. **Event Listeners (lines 655–741):** Connects click handlers for colour pads, navigation buttons, difficulty/mode chips, sound toggle, and theme selector. Handles keyboard input (`1`–`4`, `P`, and any character/`Enter` to start when no button/select is focused) and `visibilitychange` auto-pause.
13. **Initialization (lines 743–762):** Loads saved settings (validating `difficulty` and `mode` against allowed values), applies theme and sound state, highlights selected chips, and renders the leaderboard, badges, and dashboard.
