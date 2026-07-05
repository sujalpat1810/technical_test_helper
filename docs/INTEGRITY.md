# Integrity & Authorized-Use Policy

This document is a **hard design constraint**, not an afterthought. Everyone extending this project
must keep the tool on the right side of it.

## What this tool is for

Technical Test Helper is a **learning aid** for:

- Your own coding practice.
- Sandbox / practice problem sites you are permitted to use.
- Mock interviews you run yourself or with a willing partner.
- Reviewing and understanding code, algorithms, and complexity.

## What this tool must never do

- Assist during **real, proctored, or graded assessments**.
- **Hide, disguise, or obfuscate** its presence or its output.
- **Detect, evade, disable, or interfere with** proctoring software, lockdown browsers, screen
  monitoring, or any assessment-security / platform-integrity mechanism.
- Auto-scrape a live test page and answer it silently.
- Inject itself into arbitrary pages via broad host permissions or content scripts.

## How the design enforces this

| Principle | Implementation |
| --- | --- |
| Visible, not stealth | Assistant is a **side panel** the user opens deliberately (`side_panel` + `openPanelOnActionClick`). No floating/transparent overlay, no hotkey to hide. |
| User-initiated only | Nothing runs until the user pastes a problem and clicks **Ask**. No background page scraping. |
| Minimal permissions | `manifest.config.ts` requests only `sidePanel`, `storage`, and `host_permissions` for the **local gateway**. No `<all_urls>`, no tabs/scripting for arbitrary sites. |
| Explicit non-goal in code & docs | Stated in `README.md`, `manifest.config.ts` comments, and the system prompt (`packages/shared/src/prompts.ts`), so the model itself refuses stealth-cheating framing. |

## If you add page integration later (allowlist design)

Any future feature that reads the current page (e.g. "grab the problem from this practice site")
MUST:

1. Operate only against a **configurable allowlist of practice/learning domains** the user explicitly
   opts into — never a wildcard.
2. Exclude, and never special-case, domains associated with proctored exams or integrity-protected
   assessments.
3. Remain **visibly triggered** by the user, with clear on-screen indication that the assistant read
   the page.
4. Ship the allowlist as data the user can inspect and edit — not hidden logic.

If a proposed feature can't satisfy all four, it doesn't belong in this project.
