import db from "./config/db.js";

export async function ensureAcademyOperationsSchema() {
  const [columns] = await db.query("SHOW COLUMNS FROM academy_requests");
  const existing = new Set(columns.map((column) => column.Field));
  for (const name of ["checked_in_at", "started_at", "completed_at", "no_show_at"]) {
    if (!existing.has(name)) await db.query(`ALTER TABLE academy_requests ADD COLUMN ${name} DATETIME NULL`);
  }
}
