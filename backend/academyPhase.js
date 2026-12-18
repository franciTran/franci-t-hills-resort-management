export const academyPhaseSql = `CASE
  WHEN b.status = 'confirmed' AND b.started_at IS NOT NULL THEN 'teaching'
  WHEN b.status = 'confirmed' AND b.scheduled_end_at <= NOW() THEN 'needs_review'
  WHEN b.status = 'confirmed' AND b.checked_in_at IS NOT NULL THEN 'checked_in'
  ELSE b.status END`;
