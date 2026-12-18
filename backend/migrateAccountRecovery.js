import dotenv from "dotenv";
import db from "./config/db.js";

dotenv.config();

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  const [[{ existing }]] = await db.query(
    `SELECT COUNT(*) AS existing FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'accounts' AND column_name = 'session_version'`
  );
  if (!existing) {
    await db.query("ALTER TABLE accounts ADD COLUMN session_version INT UNSIGNED NOT NULL DEFAULT 0 AFTER status");
  }
  await db.query(`CREATE TABLE IF NOT EXISTS staff_invitations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    account_id BIGINT UNSIGNED NOT NULL UNIQUE,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    accepted_at DATETIME NULL,
    created_by BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES staff_profiles(account_id),
    FOREIGN KEY (created_by) REFERENCES staff_profiles(account_id),
    INDEX ix_staff_invitation_expiry (expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await db.query(`CREATE TABLE IF NOT EXISTS account_password_resets (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    account_id BIGINT UNSIGNED NOT NULL,
    kind VARCHAR(16) NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    used_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES accounts(id),
    CHECK (kind IN ('admin','customer')),
    INDEX ix_password_reset_recent (account_id, kind, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  console.log(`Account recovery schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
