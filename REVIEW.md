# Review instructions

Failure in this repo means a broken GitHub Pages subpath (`/repo/` assets 404 or blank page), any network upload of user images, broken PWA offline caching, lost IndexedDB project data, broken template editability, or weakened verification checks. Those are always Important.

- Every claim about behavior must cite a file and line number as evidence.
- If a bug is part of a repeated pattern, call out the pattern so every instance gets fixed.
- When Vite config, `manifest.webmanifest`, `sw.js`, or asset URLs change, verify that subpath hosting (`/<repo>/`) still resolves all assets and routes.
- Skip lockfiles and anything `scripts/check.sh` / CI already verifies.
- Style and naming suggestions are a Nit. Report at most 5 Nits per review.
