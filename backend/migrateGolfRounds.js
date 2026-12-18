import db from "./config/db.js";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export async function ensureGolfRoundSchema() {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  const [courseColumns] = await db.query("SHOW COLUMNS FROM golf_courses LIKE 'round_minutes'");
  if (!courseColumns.length) await db.query("ALTER TABLE golf_courses ADD COLUMN round_minutes SMALLINT UNSIGNED NULL");
  const [bookingColumns] = await db.query("SHOW COLUMNS FROM golf_bookings");
  const existing = new Set(bookingColumns.map((column) => column.Field));
  for (const [name, definition] of [
    ["assigned_staff_id", "BIGINT UNSIGNED NULL"],
    ["assigned_shift_id", "BIGINT UNSIGNED NULL"],
    ["scheduled_end_at", "DATETIME NULL"],
    ["completed_at", "DATETIME NULL"],
  ]) {
    if (!existing.has(name)) await db.query(`ALTER TABLE golf_bookings ADD COLUMN ${name} ${definition}`);
  }
  const [keys] = await db.query("SELECT CONSTRAINT_NAME FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'golf_bookings'");
  const names = new Set(keys.map((key) => key.CONSTRAINT_NAME));
  if (!names.has("fk_golf_assigned_staff")) await db.query("ALTER TABLE golf_bookings ADD CONSTRAINT fk_golf_assigned_staff FOREIGN KEY (assigned_staff_id) REFERENCES staff_profiles(account_id)");
  if (!names.has("fk_golf_assigned_shift")) await db.query("ALTER TABLE golf_bookings ADD CONSTRAINT fk_golf_assigned_shift FOREIGN KEY (assigned_shift_id) REFERENCES staff_shifts(id)");
  await db.query("UPDATE golf_courses SET round_minutes = CASE WHEN holes <= 9 THEN 120 ELSE 240 END WHERE round_minutes IS NULL");
  return databaseName;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(`Golf round schema ready in ${await ensureGolfRoundSchema()}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}
