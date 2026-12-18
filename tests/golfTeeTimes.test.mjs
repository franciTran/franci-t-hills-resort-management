import test from "node:test";
import assert from "node:assert/strict";
import { getConfiguredTeeTimes } from "../src/utils/golfTeeTimes.js";

test("does not expose tee times from an unconfigured schedule", () => {
  const slots = getConfiguredTeeTimes("highland-championship", [
    {
      courseId: "highland-championship",
      isConfigured: false,
      slots: [{ time: "07:00" }],
    },
  ]);

  assert.deepEqual(slots, []);
});

test("returns only explicit slots for the selected configured course", () => {
  const slots = getConfiguredTeeTimes("lakeside", [
    {
      courseId: "highland-championship",
      isConfigured: true,
      slots: [{ time: "07:00" }],
    },
    {
      courseId: "lakeside",
      isConfigured: true,
      slots: [{ time: "08:30" }, { time: "09:00" }],
    },
  ]);

  assert.deepEqual(slots, [{ time: "08:30" }, { time: "09:00" }]);
});
