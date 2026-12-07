# Contributing to SONORA

Thank you for your interest in contributing to **SONORA** (**GROGU STUDIOS**).

> *The world is broadcasting. Are you listening?*

---

## Development Principles

1. **Preserve existing functionality**: Never break live radio playback, the Radio Intelligence Engine, 3D Earth/Cosmos rendering, SONORA-01, or the 2D fallback.
2. **Privacy & security first**: Follow the SONORA Guardian Protocol—no undisclosed tracking, no mandatory accounts, and treat all external radio metadata/URLs as untrusted.
3. **Zero paid APIs or secrets**: Keep SONORA runnable out of the box with free, open-source tools and zero API keys.
4. **Keep `src/core/` framework-independent**: Do not import React, Three.js, or DOM APIs into `src/core/`.
5. **Measure before claiming**: Verify changes with `npm run typecheck`, `npm run test:unit`, `npm run build`, and `npm run test:e2e`.

---

## Local Setup

```bash
git clone <repository-url>
cd sonora
npm install
npm run dev
```

Open http://localhost:5173 in a modern desktop or mobile browser.

---

## Running Checks & Tests

```bash
npm run typecheck      # TypeScript strict check
npm run test:unit      # Guardian security, Listening Intelligence, Avatars & Astronomy unit tests
npm run build          # Production build with strict CSP
npm run test:e2e       # Playwright across Chromium, Firefox, WebKit & mobile emulations
```

To regenerate the 100 static local SVG space avatars after editing `scripts/generate-avatars.mjs`:

```bash
npm run generate:avatars
```

---

## Licensing of Contributions

**SONORA is dual-licensed under `MIT OR Apache-2.0`, at the recipient's option.**

By submitting a contribution (such as a pull request, patch, or code snippet) to SONORA, you confirm that you have the right to submit your contribution under **both** available licensing options (`MIT` and `Apache-2.0`), without additional terms or conditions.

No separate Contributor Licence Agreement (CLA) is required. Third-party assets or code with incompatible or unverified licensing must not be submitted.

---

## Pull Request Guidelines

- Keep PRs focused on one clear fix or improvement.
- Include reproduction steps and test verification results in your PR description.
- Add or update unit/Playwright tests for bug fixes and new behaviors.
- Never commit `.env`, personal local paths, temporary test outputs, or unverified third-party copyrighted assets.
- By contributing, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).
