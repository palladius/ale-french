# Ale French / Slinguazzo — Justfile

uv_env := "UV_CACHE_DIR=/tmp/uv-cache UV_LINK_MODE=copy UV_INDEX_URL=https://pypi.org/simple"

# Run the FULL unit test suite (same command as CI: .github/workflows/test.yml)
test:
    node --test tests/*.test.mjs

# Generate missing French TTS audio clips via gemini-3.8-flash-tts (incremental, skips existing valid MP3s)
tts *args:
    node scripts/generate-tts.mjs {{args}}

# Generate missing German TTS audio clips & Nano Banana images
german-assets:
    node scripts/generate-german-images.mjs
    node scripts/generate-german-tts.mjs

# .gitignore keeps .env (API keys) and .chumbia.touch out; the pathspec excludes them again as a belt-and-braces guard.
# Usage: just deploy "fix(quiz): ..."
# Run full tests, then commit non-ignored changes with YOUR message and push to GitHub Pages
deploy msg: test
    git add -A -- . ':(exclude).env' ':(exclude).env.*' ':(exclude).chumbia.touch'
    git commit -m "{{msg}}"
    git push origin main

# Generate missing Gemini 3.8 TTS MP3s, run tests, and deploy with YOUR message
tts-deploy msg: tts
    just deploy "{{msg}}"

# Re-stamp ?v=<sha256[:8]> cache-busting on every local JS/CSS ref (run after editing ANY shared asset)
stamp *args:
    node scripts/stamp-assets.mjs {{args}}

# Serve locally on port 8000
serve port="8000":
    python3 -m http.server {{port}}

# POST /v1/scores is STUBBED by default: nothing is written to production Firestore (--live to opt in).
# Playwright E2E playability tests as Bot (ephemeral server, Firestore stubbed)
integration-test *args:
    {{uv_env}} uv run --with playwright python3 scripts/integration-test.py {{args}}

# Same E2E but with REAL score submission to production Firestore (is_bot=true). Use sparingly.
integration-test-live *args:
    {{uv_env}} uv run --with playwright python3 scripts/integration-test.py --live {{args}}

# Run ONE random exam (any language) end-to-end, stubbed Firestore
integration-test-random:
    {{uv_env}} uv run --with playwright python3 scripts/integration-test.py --random --skip-variability

# Mutation smoke: apply known answer-checking bugs (M1..M9) to a temp copy and prove the E2E catches each one
mutation-smoke *args:
    {{uv_env}} uv run --with playwright python3 scripts/mutation-smoke.py {{args}}
