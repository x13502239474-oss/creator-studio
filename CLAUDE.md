# Project Rules

Run `bash scripts/check.sh` to verify changes. CI runs the exact same script on every PR.

## What you cannot see from the code

- This PWA is deployed to GitHub Pages under a repository subpath (`/<repo-name>/`) using `VITE_BASE_PATH=./` and Hash Routing; keep all asset, icon, manifest, and Service Worker paths relative because root-absolute `/assets/...` breaks in production.
- All image processing must stay 100% local in the browser (Canvas / OffscreenCanvas / IndexedDB); never introduce backend uploads, third-party image APIs, or online-only CDN dependencies for core features.
- Keep `IndexedDB` (`creator-studio-db`) stores and project JSON structures backwards-compatible, since there is no cloud database to migrate from.
- Do not modify `scripts/check.sh`, `.claude/hooks/`, `.claude/settings.json`, or `tests/acceptance/` to make a failing check pass; if a check appears wrong, stop and report why.
