// Called inside the reservation transaction. Locking the opted-in instructor rows
// serializes simultaneous requests before checking or creating working hours.
export async function chooseInstructor(connection, date, time, durationMinutes) {
  if (!Number.isSafeInteger(Number(durationMinutes)) || Number(durationMinutes) < 1) return null;
  const startsAt = `${date} ${time}:00`;
  const [[{ endsAt }]] = await connection.execute(
    "SELECT DATE_FORMAT(DATE_ADD(?, INTERVAL ? MINUTE), '%Y-%m-%d %H:%i:%s') AS endsAt",
    [startsAt, Number(durationMinutes)]
  );
  // Lessons stay within the Academy's staffed hours; no midnight or excessive shifts.
  if (time < "07:00" || endsAt.slice(0, 10) !== date || endsAt.slice(11, 16) > "20:00") return null;

  const [instructors] = await connection.execute(`SELECT a.id, a.display_name AS name
    FROM accounts a JOIN staff_profiles sp ON sp.account_id = a.id
    JOIN account_roles ar ON ar.account_id = a.id
    JOIN roles r ON r.id = ar.role_id AND r.code = 'instructor'
    JOIN staff_invitations i ON i.account_id = a.id AND i.accepted_at IS NOT NULL
    WHERE a.status = 'active' AND sp.academy_auto_schedule = 1
    ORDER BY a.id FOR UPDATE`);
  if (!instructors.length) return null;

  const [loads] = await connection.execute(`SELECT instructor_id AS instructorId, COUNT(*) AS lessons,
    COALESCE(SUM(TIMESTAMPDIFF(MINUTE, preferred_at, scheduled_end_at)), 0) AS minutes
    FROM academy_requests WHERE status = 'confirmed' AND DATE(preferred_at) = ?
      AND instructor_id IS NOT NULL GROUP BY instructor_id`, [date]);
  const byId = new Map(loads.map((row) => [Number(row.instructorId), row]));
  instructors.sort((a, b) => Number(byId.get(Number(a.id))?.lessons || 0) - Number(byId.get(Number(b.id))?.lessons || 0) || Number(a.id) - Number(b.id));

  for (const instructor of instructors) {
    if (Number(byId.get(Number(instructor.id))?.minutes || 0) + Number(durationMinutes) > 480) continue;
    const [[occupied]] = await connection.execute(`SELECT id FROM academy_requests
      WHERE instructor_id = ? AND status = 'confirmed'
        AND preferred_at < ? AND COALESCE(scheduled_end_at, DATE_ADD(preferred_at, INTERVAL 1 DAY)) > ? LIMIT 1`,
    [instructor.id, endsAt, startsAt]);
    if (occupied) continue;
    const [overlapping] = await connection.execute(`SELECT id,
      DATE_FORMAT(starts_at, '%Y-%m-%d %H:%i:%s') AS startsAt,
      DATE_FORMAT(ends_at, '%Y-%m-%d %H:%i:%s') AS endsAt
      FROM instructor_availability WHERE instructor_id = ? AND status = 'open'
        AND starts_at < ? AND ends_at > ? ORDER BY starts_at`, [instructor.id, endsAt, startsAt]);
    if (overlapping.length && !overlapping.some((shift) => shift.startsAt <= startsAt && shift.endsAt >= endsAt)) continue;
    return { id: instructor.id, name: instructor.name, startsAt, endsAt, needsShift: !overlapping.length };
  }
  return null;
}

export async function assignInstructor(connection, choice, customerId, bookingId) {
  if (choice.needsShift) {
    // A system-created shift is exactly the lesson interval, and is auditable.
    await connection.execute(`INSERT INTO instructor_availability
      (instructor_id, starts_at, ends_at, created_by) VALUES (?, ?, ?, ?)`,
    [choice.id, choice.startsAt, choice.endsAt, choice.id]);
  }
  await connection.execute(`UPDATE academy_requests SET instructor_id = ?, scheduled_end_at = ?,
    confirmed_at = NOW(), status = 'confirmed' WHERE id = ?`, [choice.id, choice.endsAt, bookingId]);
  await connection.execute(`INSERT INTO booking_status_events
    (academy_request_id, old_status, new_status, reason) VALUES (?, 'requested', 'confirmed', 'Automatically assigned an available instructor')`, [bookingId]);
  await connection.execute(`INSERT INTO audit_events (action, entity_type, entity_id, details)
    VALUES ('academy.auto_assigned', 'academy_requests', ?, ?)`,
  [String(bookingId), JSON.stringify({ instructorId: choice.id, startsAt: choice.startsAt, endsAt: choice.endsAt })]);
  await connection.execute(`INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?), (?, ?, ?)`,
    [customerId, 'Lịch học Golf đã xác nhận / Golf lesson confirmed',
      `Buổi học Golf Academy #${bookingId} đã được xếp với ${choice.name} lúc ${choice.startsAt}. / Your lesson is confirmed.`,
      choice.id, 'Buổi học Golf mới / New Golf lesson',
      `Bạn được phân công buổi học #${bookingId} lúc ${choice.startsAt}. / You have been assigned a lesson.`]);
}
