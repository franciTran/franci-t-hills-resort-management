import db from "./config/db.js";

export async function ensureSailingSlotsSchema() {
  await db.query(`CREATE TABLE IF NOT EXISTS sailing_daily_slots (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    experience_id BIGINT UNSIGNED NOT NULL,
    starts_on DATE NOT NULL,
    ends_on DATE NOT NULL,
    departs_at TIME NOT NULL,
    returns_at TIME NOT NULL,
    capacity SMALLINT UNSIGNED NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    UNIQUE KEY uq_sailing_slot (experience_id, starts_on, departs_at),
    CONSTRAINT fk_sailing_slot_experience FOREIGN KEY (experience_id) REFERENCES leisure_experiences(id),
    CONSTRAINT chk_sailing_slot_times CHECK (returns_at > departs_at),
    CONSTRAINT chk_sailing_slot_dates CHECK (ends_on >= starts_on),
    CONSTRAINT chk_sailing_slot_capacity CHECK (capacity > 0)
  )`);
  const [columns] = await db.query("SHOW COLUMNS FROM leisure_bookings");
  if (!columns.some((column) => column.Field === "sailing_slot_id")) {
    await db.query("ALTER TABLE leisure_bookings ADD COLUMN sailing_slot_id BIGINT UNSIGNED NULL, ADD CONSTRAINT fk_leisure_sailing_slot FOREIGN KEY (sailing_slot_id) REFERENCES sailing_daily_slots(id)");
  }
  if (!columns.some((column) => column.Field === "passenger_count")) {
    await db.query("ALTER TABLE leisure_bookings ADD COLUMN passenger_count SMALLINT UNSIGNED NOT NULL DEFAULT 1");
  }
}

if (process.argv[1]?.endsWith("migrateSailingSlots.js")) {
  try { await ensureSailingSlotsSchema(); console.log("Sailing slot schema is ready."); }
  finally { await db.end(); }
}
