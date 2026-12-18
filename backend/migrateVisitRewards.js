import db from "./config/db.js";

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  await db.query(`CREATE TABLE IF NOT EXISTS resort_visits (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT UNSIGNED NOT NULL,
    starts_on DATE NOT NULL,
    ends_on DATE NOT NULL,
    stay_booking_id BIGINT UNSIGNED NULL UNIQUE,
    day_on DATE NULL,
    discount_source_visit_id BIGINT UNSIGNED NULL UNIQUE,
    UNIQUE KEY uq_visit_day (customer_id, day_on),
    INDEX ix_visit_customer_dates (customer_id, starts_on, ends_on),
    FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
    FOREIGN KEY (stay_booking_id) REFERENCES stay_bookings(id),
    FOREIGN KEY (discount_source_visit_id) REFERENCES resort_visits(id),
    CHECK (ends_on > starts_on),
    CHECK ((stay_booking_id IS NULL) <> (day_on IS NULL))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  const [[{ columnCount }]] = await db.query(`SELECT COUNT(*) AS columnCount FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'invoices' AND column_name = 'visit_id'`);
  if (!columnCount) await db.query("ALTER TABLE invoices ADD COLUMN visit_id BIGINT UNSIGNED NULL");
  const [[{ keyCount }]] = await db.query(`SELECT COUNT(*) AS keyCount FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'invoices' AND constraint_name = 'fk_invoice_visit'`);
  if (!keyCount) await db.query("ALTER TABLE invoices ADD CONSTRAINT fk_invoice_visit FOREIGN KEY (visit_id) REFERENCES resort_visits(id)");
  await db.execute(`INSERT INTO system_settings (setting_key, setting_value)
    VALUES ('visit_reward_policy', ?) ON DUPLICATE KEY UPDATE setting_key = setting_key`,
  [JSON.stringify({ currency: "USD", qualifyingSpend: "500.00", discountPercent: 5, use: "next_visit_once" })]);
  await db.execute("DELETE FROM system_settings WHERE setting_key = 'signed_in_discount'");
  console.log(`Visit reward schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
