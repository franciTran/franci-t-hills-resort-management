import db from "./config/db.js";

export async function ensureGolfOperationsSchema() {
  const [columns] = await db.query("SHOW COLUMNS FROM golf_bookings");
  const existing = new Set(columns.map((column) => column.Field));
  for (const name of ["checked_in_at", "started_at", "no_show_at"]) {
    if (!existing.has(name)) await db.query(`ALTER TABLE golf_bookings ADD COLUMN ${name} DATETIME NULL`);
  }
  const [checks] = await db.query(`SELECT tc.CONSTRAINT_NAME AS name, cc.CHECK_CLAUSE AS clause
    FROM information_schema.TABLE_CONSTRAINTS tc
    JOIN information_schema.CHECK_CONSTRAINTS cc
      ON cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA AND cc.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
    WHERE tc.TABLE_SCHEMA = DATABASE() AND tc.TABLE_NAME = 'golf_bookings'
      AND tc.CONSTRAINT_TYPE = 'CHECK'`);
  const statusCheck = checks.find((check) => /status/.test(check.clause) && /requested/.test(check.clause));
  if (statusCheck && !/no_show/.test(statusCheck.clause)) {
    if (!/^[a-zA-Z0-9_]+$/.test(statusCheck.name)) throw new Error("Invalid Golf status constraint name.");
    await db.query(`ALTER TABLE golf_bookings DROP CHECK \`${statusCheck.name}\`,
      ADD CONSTRAINT chk_golf_booking_status CHECK (status IN ('requested','confirmed','cancelled','completed','no_show'))`);
  }
}
