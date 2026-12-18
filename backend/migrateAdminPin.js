import db from "./config/db.js";

export async function ensureAdminPinSchema() {
  await db.query(`CREATE TABLE IF NOT EXISTS admin_pin_security (
    account_id BIGINT UNSIGNED PRIMARY KEY,
    pin_hash VARCHAR(255) NOT NULL,
    failed_attempts INT UNSIGNED NOT NULL DEFAULT 0,
    locked_until DATETIME NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES staff_profiles(account_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await db.query(`CREATE TABLE IF NOT EXISTS admin_gate_sessions (
    id CHAR(36) PRIMARY KEY,
    account_id BIGINT UNSIGNED NOT NULL,
    is_unlocked BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at DATETIME NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES staff_profiles(account_id),
    INDEX ix_admin_gate_account (account_id),
    INDEX ix_admin_gate_expiry (expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}
