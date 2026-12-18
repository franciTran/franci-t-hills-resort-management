# Public Reserve Golf Implementation Plan

> **For agentic workers:** Execute inline with a failing test before implementation.

**Goal:** Enable the public reservation form to select a configured Golf course, 1–8 players, and optional Golf add-ons from the shared domain data.

**Architecture:** `Reserve.jsx` remains the sole page component. A small pure helper validates the Golf-only fields so its rules can be tested with Node's built-in test runner. All selectable course and add-on values come from `src/data/golfData.js`; no tee slot or price is derived.

**Tech Stack:** React, React Router, Tailwind CSS, Node test runner.

**Spec:** User-approved Golf implementation request in this conversation.

## Global Constraints

- Modify only files necessary for Public Reserve Golf.
- Use `GOLF_COURSES` and `GOLF_ADD_ONS` as the source of truth.
- Golf player count is 1–8; no price or tee-time data is created.
- Stay and Wellness flows remain unchanged.

## Review Focus

- Golf requests reject a missing or unknown course ID.
- Golf requests reject player counts outside 1–8.
- Add-on choices are persisted as IDs, not names or prices.
- Stay and Wellness do not receive Golf-only validation.

### Task 1: Golf reservation form state and validation

**Files:**
- Create: `src/utils/golfReservation.js`
- Create: `tests/golfReservation.test.mjs`
- Modify: `src/pages/Reserve.jsx`

- [x] Write failing Node tests for accepted course IDs, rejected unknown IDs, player range 1–8, and add-on ID normalization.
- [x] Run `node --test tests/golfReservation.test.mjs` and verify failure before the helper exists.
- [x] Implement pure Golf validation and add-on normalization in `src/utils/golfReservation.js`.
- [x] Update `Reserve.jsx` to render Golf-only course, player and add-on controls from `golfData.js`, preserve them through login return, and validate before submit.
- [x] Run the Node test and `npm.cmd run build`.
