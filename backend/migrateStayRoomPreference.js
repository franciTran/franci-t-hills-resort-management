import db from "./config/db.js";

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  const [[{ columnCount }]] = await db.query(`SELECT COUNT(*) AS columnCount FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'stay_booking_rooms' AND column_name = 'preferred_room_id'`);
  if (!columnCount) await db.query("ALTER TABLE stay_booking_rooms ADD COLUMN preferred_room_id BIGINT UNSIGNED NULL");

  const [[{ indexCount }]] = await db.query(`SELECT COUNT(*) AS indexCount FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'stay_booking_rooms' AND index_name = 'ix_stay_preferred_room'`);
  if (!indexCount) await db.query("CREATE INDEX ix_stay_preferred_room ON stay_booking_rooms (preferred_room_id, room_type_id)");

  const [[{ keyCount }]] = await db.query(`SELECT COUNT(*) AS keyCount FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'stay_booking_rooms' AND constraint_name = 'fk_stay_preferred_room'`);
  if (!keyCount) await db.query(`ALTER TABLE stay_booking_rooms ADD CONSTRAINT fk_stay_preferred_room
    FOREIGN KEY (preferred_room_id, room_type_id) REFERENCES rooms(id, room_type_id)`);
  console.log(`Stay room preference schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
