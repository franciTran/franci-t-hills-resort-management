export function getConfiguredTeeTimes(courseId, schedules) {
  const schedule = schedules.find(
    (item) => item.courseId === courseId && item.isConfigured
  );

  return schedule?.slots || [];
}
