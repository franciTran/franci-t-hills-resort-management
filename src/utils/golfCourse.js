export function findGolfCourseBySlug(slug, courses) {
  return courses.find((course) => course.slug === slug) || null;
}
