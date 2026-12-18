import test from "node:test";
import assert from "node:assert/strict";
import { GOLF_ADD_ONS, GOLF_BOOKING_RULES, GOLF_COURSES } from "../src/data/golfData.js";
import {
  normalizeGolfAddOnIds,
  validateGolfReservation,
} from "../src/utils/golfReservation.js";

test("accepts a configured course and up to eight players", () => {
  const result = validateGolfReservation(
    {
      courseId: "highland-championship",
      players: "8",
    },
    GOLF_COURSES,
    GOLF_BOOKING_RULES
  );

  assert.deepEqual(result, {
    isValid: true,
    value: {
      courseId: "highland-championship",
      players: 8,
    },
  });
});

test("rejects an unknown course and player count outside the booking range", () => {
  const unknownCourse = validateGolfReservation(
    { courseId: "east-course", players: "2" },
    GOLF_COURSES,
    GOLF_BOOKING_RULES
  );
  const tooManyPlayers = validateGolfReservation(
    { courseId: "lakeside", players: "9" },
    GOLF_COURSES,
    GOLF_BOOKING_RULES
  );

  assert.equal(unknownCourse.isValid, false);
  assert.match(unknownCourse.error, /course/i);
  assert.equal(tooManyPlayers.isValid, false);
  assert.match(tooManyPlayers.error, /8/);
});

test("keeps only unique supported add-on IDs", () => {
  assert.deepEqual(
    normalizeGolfAddOnIds(
      ["caddie", "caddie", "unknown", "club-rental"],
      GOLF_ADD_ONS
    ),
    ["caddie", "club-rental"]
  );
});
