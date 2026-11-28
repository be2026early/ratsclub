# Rats Club (Stage 1)
- Build: `node build.mjs` (needs react, react-dom and esbuild)
- Logic tests: `tsx --test tests/logic.test.ts`
- Browser test: `python3 tests/e2e.py`
- Run: open `dist/index.html` through any web server.

Built: onboarding, profile, targets, dashboard (quick food log, water, workout check-off, weight, streak, week),
Apple Health export import (weight, steps), backup and restore.

Next: 2 nutrition and meals, 3 workouts, 4 streaks, 5 backgrounds and themes, 6 analytics and polish.
Live Health sync needs a native build (e.g. Capacitor with a health plugin); not built or tested yet.
