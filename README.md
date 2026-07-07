# Focus Flow

A simple Pomodoro-style focus timer that runs entirely in the browser. Track focus sessions, short and long breaks, and keep a running task list — all state is saved to `localStorage`, so your tasks and streak persist between visits.

## Features

- Work / short break / long break timer modes with a circular progress ring
- Configurable session lengths (work, short break, long break)
- Task list with per-task Pomodoro counts, completion checkboxes, and removal
- Daily session streak counter
- Audio chime when a session ends

## Running locally

No build step or dependencies are required. Just open `index.html` in your browser:

```bash
open index.html   # macOS
start index.html  # Windows
```

Or serve the folder with any static file server, e.g.:

```bash
npx serve .
```

## Project structure

- `index.html` — markup and layout
- `style.css` — styling and theme
- `script.js` — timer logic, task management, and persistence
