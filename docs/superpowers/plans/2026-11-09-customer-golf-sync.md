# Customer Golf Synchronization Implementation Plan

> **For agentic workers:** Execute inline with a failing test before implementation.

**Goal:** Make Customer Golf use the six shared Golf courses, 1–8 player rule and shared add-ons without showing unconfigured tee times.

**Architecture:** `CustomerGolf.jsx` consumes `golfData.js` directly. A small utility exposes tee times only from schedules explicitly configured by Admin; with today's empty schedules, the customer sees the transparent unavailable state instead of demo times.

**Tech Stack:** React, Tailwind CSS, Node test runner.

**Spec:** User-approved Golf implementation request in this conversation.

## Global Constraints

- Do not change authentication, sidebar, membership information or language context.
- Use `GOLF_COURSES`, `GOLF_ADD_ONS`, `GOLF_BOOKING_RULES` and `GOLF_TEE_TIME_SCHEDULES`.
- Never generate demo or inferred tee-time slots.
- Do not change Public Reserve or Admin Golf in this task.

### Task 1: Customer Golf shared data integration

**Files:**
- Create: `src/utils/golfTeeTimes.js`
- Create: `tests/golfTeeTimes.test.mjs`
- Modify: `src/pages/CustomerGolf.jsx`

- [x] Write a failing test that excludes unconfigured schedules and returns only explicit configured slots.
- [x] Implement the tee-time selector helper.
- [x] Replace Customer Golf's East/West courses, 1–4 player limit and hard-coded tee times with the shared data and three shared add-ons.
- [x] Render a clear unavailable state and disable tee-time submission when no configured slot exists.
- [x] Run Node tests and the production build.
