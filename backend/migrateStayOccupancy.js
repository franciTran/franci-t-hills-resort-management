import db from "./config/db.js";

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  const columns = [
    ["checked_in_at", "DATETIME NULL"],
    ["checked_out_at", "DATETIME NULL"],
    ["checked_in_by", "BIGINT UNSIGNED NULL"],
    ["checked_out_by", "BIGINT UNSIGNED NULL"],
  ];
  for (const [name, definition] of columns) {
    const [[{ count }]] = await db.execute(`SELECT COUNT(*) AS count FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = 'stay_booking_rooms' AND column_name = ?`, [name]);
    if (!count) await db.query(`ALTER TABLE stay_booking_rooms ADD COLUMN ${name} ${definition}`);
  }
  for (const [name, column] of [["fk_stay_checked_in_by", "checked_in_by"], ["fk_stay_checked_out_by", "checked_out_by"]]) {
    const [[{ count }]] = await db.execute(`SELECT COUNT(*) AS count FROM information_schema.table_constraints
      WHERE constraint_schema = DATABASE() AND table_name = 'stay_booking_rooms' AND constraint_name = ?`, [name]);
    if (!count) await db.query(`ALTER TABLE stay_booking_rooms ADD CONSTRAINT ${name} FOREIGN KEY (${column}) REFERENCES staff_profiles(account_id)`);
  }
  const [[{ checkCount }]] = await db.query(`SELECT COUNT(*) AS checkCount FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'stay_booking_rooms' AND constraint_name = 'chk_stay_checkout_after_checkin'`);
  if (!checkCount) await db.query(`ALTER TABLE stay_booking_rooms ADD CONSTRAINT chk_stay_checkout_after_checkin
    CHECK (checked_out_at IS NULL OR (checked_in_at IS NOT NULL AND checked_out_at >= checked_in_at))`);
  const [[{ indexCount }]] = await db.query(`SELECT COUNT(*) AS indexCount FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'stay_booking_rooms' AND index_name = 'ix_stay_room_occupancy'`);
  if (!indexCount) await db.query("CREATE INDEX ix_stay_room_occupancy ON stay_booking_rooms (room_id, checked_in_at, checked_out_at)");
  console.log(`Stay occupancy schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
