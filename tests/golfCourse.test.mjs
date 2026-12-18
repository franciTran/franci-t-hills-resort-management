import test from "node:test";
import assert from "node:assert/strict";
import { GOLF_COURSES } from "../src/data/golfData.js";
import { findGolfCourseBySlug } from "../src/utils/golfCourse.js";

test("resolves every official public course route to its shared course", () => {
  for (const course of GOLF_COURSES) {
    assert.equal(findGolfCourseBySlug(course.slug, GOLF_COURSES)?.id, course.id);
  }
});

test("does not resolve an unknown course route", () => {
  assert.equal(findGolfCourseBySlug("east-course", GOLF_COURSES), null);
});
