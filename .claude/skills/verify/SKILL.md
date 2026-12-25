---
name: verify
description: Run and verify Creator Studio from a fresh build like a real user before opening a PR.
---

# Verify

Run these steps after any non-trivial change and include the actual command output in your final summary:

1. Run the deterministic check entrypoint:
   ```bash
   bash scripts/check.sh
   ```
2. Start the production build preview locally:
   ```bash
   npx vite preview --host 127.0.0.1 --port 4173
   ```
3. Verify the real rendered entry (`http://127.0.0.1:4173/`) returns HTTP 200 with the expected title, PWA `manifest.webmanifest`, and `sw.js`, and exercise at least one empty-state or invalid-input flow (e.g., empty batch queue or invalid target compression size).
4. Stop the preview server cleanly and report exact commands run and observed output.
