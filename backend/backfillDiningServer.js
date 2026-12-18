import db from "./config/db.js";

// One-time repair for confirmed dinner bookings that predate automatic staff assignment.
const bookingIds = [52, 53];
const dinnerDate = "2026-12-14";
const connection = await db.getConnection();
try {
  const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills") throw new Error("Refusing to update another database.");
  await connection.beginTransaction();
  const [[admin]] = await connection.query(`SELECT a.id FROM accounts a
    JOIN staff_profiles sp ON sp.account_id = a.id
    JOIN account_roles ar ON ar.account_id = a.id JOIN roles r ON r.id = ar.role_id
    WHERE r.code = 'admin' AND a.status = 'active' ORDER BY a.id LIMIT 1`);
  const [[server]] = await connection.query(`SELECT a.id, a.display_name AS name FROM accounts a
    JOIN staff_profiles sp ON sp.account_id = a.id
    JOIN account_roles ar ON ar.account_id = a.id JOIN roles r ON r.id = ar.role_id
    WHERE r.code = 'resort_staff' AND sp.job_title = 'Nhân viên Nhà hàng'
      AND a.status = 'active' ORDER BY a.id LIMIT 1 FOR UPDATE`);
  if (!admin || !server) throw new Error("Active Admin or restaurant employee is missing.");
  const [bookings] = await connection.execute(`SELECT id, status, assigned_server_id AS serverId,
    DATE_FORMAT(preferred_at, '%Y-%m-%d %H:%i') AS preferredAt
    FROM dining_bookings WHERE id IN (?, ?) ORDER BY id FOR UPDATE`, bookingIds);
  if (bookings.length !== bookingIds.length || bookings.some((booking) => booking.status !== "confirmed"
    || booking.preferredAt !== `${dinnerDate} 17:00` || (booking.serverId && booking.serverId !== server.id))) {
    throw new Error("Historical bookings differ from the expected dinner; no changes made.");
  }
  const unassigned = bookings.filter((booking) => !booking.serverId);
  if (!unassigned.length) {
    await connection.rollback();
    console.log("Both dinner bookings already have a restaurant employee; no changes made.");
  } else {
    const [[shift]] = await connection.execute(`SELECT id FROM staff_shifts WHERE staff_id = ? AND status = 'open'
      AND starts_at <= ? AND ends_at >= ? LIMIT 1 FOR UPDATE`,
    [server.id, `${dinnerDate} 17:00:00`, `${dinnerDate} 22:00:00`]);
    if (!shift) {
      const [[overlap]] = await connection.execute(`SELECT id FROM staff_shifts WHERE staff_id = ? AND status = 'open'
        AND starts_at < ? AND ends_at > ? LIMIT 1`,
      [server.id, `${dinnerDate} 22:00:00`, `${dinnerDate} 17:00:00`]);
      if (overlap) throw new Error("Employee has a partially overlapping shift; review it manually.");
      await connection.execute(`INSERT INTO staff_shifts (staff_id, starts_at, ends_at, status, created_by)
        VALUES (?, ?, ?, 'open', ?)`, [server.id, `${dinnerDate} 17:00:00`, `${dinnerDate} 22:00:00`, admin.id]);
    }
    for (const booking of unassigned) {
      await connection.execute("UPDATE dining_bookings SET assigned_server_id = ? WHERE id = ?", [server.id, booking.id]);
      await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details)
        VALUES (?, 'dining.server_assigned', 'dining_bookings', ?, ?)`,
      [admin.id, String(booking.id), JSON.stringify({ serverId: server.id, reason: "Backfill for confirmed dinner" })]);
    }
    await connection.commit();
    console.log(`Assigned ${server.name} to ${unassigned.length} confirmed dinner bookings on ${dinnerDate}.`);
  }
} catch (error) {
  await connection.rollback();
  console.error(error.message);
  process.exitCode = 1;
} finally {
  connection.release();
  await db.end();
}
