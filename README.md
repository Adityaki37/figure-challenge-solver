# Figure Challenge Solver

Stagehand-based automation for the Figure browser challenge. This repository contains the challenge runner, a small session decoder utility, and the minimum setup needed for someone else to clone and run it locally.

## What is included

- `automation.ts`: Main end-to-end solver
- `session_decoder.ts`: CLI helper for decoding the challenge session payload
- `.env.example`: Required environment variable template
- `artifacts/`: Runtime screenshots and outputs written during a run (ignored by git)

## Requirements

- Node.js 20 or newer
- A `GOOGLE_GENERATIVE_AI_API_KEY` value for the Stagehand model configuration
- No Browserbase credential is required for the current setup because the script runs Stagehand in local mode

## Setup

```bash
npm install
cp .env.example .env
```

PowerShell alternative:

```powershell
Copy-Item .env.example .env
```

Add your API key to `.env`, then run:

```bash
npm start
```

To decode a captured `wo_session` token directly:

```bash
npm run decode-session -- <BASE64_TOKEN>
```

To type-check the project:

```bash
npm run check
```

To scan the files that would be pushed for common secrets or personal data:

```bash
npm run audit:public
```

## Repository notes

- Generated screenshots are written to `artifacts/` instead of the repo root.
- Local dependencies, temporary reference material, and machine-specific files are intentionally excluded from source control.
- The target challenge URL can be overridden with `FIGURE_CHALLENGE_URL`.
- This local clone is configured with a `pre-push` hook that runs the public-repo audit automatically.
- Stagehand debug logging is off by default to reduce the chance of leaking runtime details into shared logs.

## Before publishing

- Confirm you are comfortable making challenge automation code public.
- If any logic was adapted from third-party reference material, verify you have the right to publish that derivative work.
- Add a `LICENSE` file if you want to permit reuse by others.
