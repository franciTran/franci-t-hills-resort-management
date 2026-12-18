import dotenv from "dotenv";
import db from "./config/db.js";

dotenv.config();

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  for (const [table, column, definition] of [
    ["academy_programs", "duration_minutes", "SMALLINT UNSIGNED NULL"],
    ["academy_requests", "scheduled_end_at", "DATETIME NULL"],
  ]) {
    const [[{ existing }]] = await db.query(`SELECT COUNT(*) AS existing FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`, [table, column]);
    if (!existing) await db.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
  const [[{ durationCheck }]] = await db.query(`SELECT COUNT(*) AS durationCheck FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'academy_programs'
      AND constraint_name = 'chk_academy_program_duration'`);
  if (!durationCheck) await db.query(`ALTER TABLE academy_programs ADD CONSTRAINT chk_academy_program_duration
    CHECK (duration_minutes IS NULL OR duration_minutes > 0)`);
  await db.query(`CREATE TABLE IF NOT EXISTS instructor_availability (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    instructor_id BIGINT UNSIGNED NOT NULL,
    starts_at DATETIME NOT NULL, ends_at DATETIME NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'open',
    created_by BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (instructor_id) REFERENCES staff_profiles(account_id),
    FOREIGN KEY (created_by) REFERENCES staff_profiles(account_id),
    CHECK (ends_at > starts_at), CHECK (status IN ('open','closed')),
    INDEX ix_instructor_availability (instructor_id, starts_at, ends_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  console.log(`Academy scheduling schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
