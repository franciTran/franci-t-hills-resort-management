# Public Golf Course Guide Implementation Plan

> **For agentic workers:** Execute inline with a failing test before implementation.

**Goal:** Provide one public Course Guide page for each of the six shared Golf courses and route a selected course into Public Reserve.

**Architecture:** A slug lookup utility resolves `GOLF_COURSES` for the shared `GolfCourseDetail` page. Optional course sections render only if their fields exist in the central data. The existing Public Golf page links to the detail route; the detail booking CTA passes the selected `courseId` to Reserve.

**Tech Stack:** React, React Router, Tailwind CSS, Node test runner.

**Spec:** User-provided Course Guide request in this conversation.

## Global Constraints

- Use `src/data/golfData.js` as the only course source.
- Do not invent technical specifications, facilities, images or tee times.
- Reuse Navbar, Footer and Reveal with the existing public design system.
- Keep Stay and Wellness flows unchanged.

### Task 1: Shared route and course lookup

**Files:**
- Create: `src/utils/golfCourse.js`
- Create: `tests/golfCourse.test.mjs`
- Create: `src/pages/GolfCourseDetail.jsx`
- Modify: `src/App.jsx`
- Modify: `src/pages/Golf.jsx`
- Modify: `src/pages/Reserve.jsx`

- [x] Write failing tests for resolving every official slug and rejecting an unknown slug.
- [x] Implement the slug lookup helper.
- [x] Add the shared detail page and `/golf/:courseSlug` route.
- [x] Replace each Public Golf guide CTA with its matching detail route.
- [x] Pass the selected `courseId` through Book This Course and initialize the existing Golf Reserve form with it.
- [x] Run Node tests and production build.
