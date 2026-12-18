import dotenv from "dotenv";
import db from "./config/db.js";

dotenv.config();

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  await db.query(`CREATE TABLE IF NOT EXISTS therapist_availability (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    therapist_id BIGINT UNSIGNED NOT NULL,
    starts_at DATETIME NOT NULL,
    ends_at DATETIME NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'open',
    created_by BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (therapist_id) REFERENCES staff_profiles(account_id),
    FOREIGN KEY (created_by) REFERENCES staff_profiles(account_id),
    CHECK (ends_at > starts_at), CHECK (status IN ('open','closed')),
    INDEX ix_therapist_availability (therapist_id, starts_at, ends_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  console.log(`Therapist availability schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
