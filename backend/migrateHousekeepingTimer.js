import db from "./config/db.js";

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  const [[{ count }]] = await db.query(`SELECT COUNT(*) AS count FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'rooms' AND column_name = 'housekeeping_ready_at'`);
  if (!count) await db.query("ALTER TABLE rooms ADD COLUMN housekeeping_ready_at DATETIME NULL");
  const [[{ indexCount }]] = await db.query(`SELECT COUNT(*) AS indexCount FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'rooms' AND index_name = 'ix_rooms_housekeeping_ready'`);
  if (!indexCount) await db.query("CREATE INDEX ix_rooms_housekeeping_ready ON rooms (housekeeping_status, housekeeping_ready_at)");
  if (!count) await db.query(`UPDATE rooms r JOIN (
      SELECT room_id, MAX(checked_out_at) AS last_checkout FROM stay_booking_rooms
      WHERE room_id IS NOT NULL AND checked_out_at IS NOT NULL GROUP BY room_id
    ) history ON history.room_id = r.id
    SET r.housekeeping_ready_at = DATE_ADD(history.last_checkout, INTERVAL 45 MINUTE)
    WHERE r.status = 'active' AND r.housekeeping_status = 'cleaning'
      AND r.housekeeping_ready_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM stay_booking_rooms current_stay
        WHERE current_stay.room_id = r.id AND current_stay.checked_in_at IS NOT NULL
          AND current_stay.checked_out_at IS NULL)`);
  console.log(`Housekeeping timer schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
