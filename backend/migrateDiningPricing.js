import "dotenv/config";
import db from "./config/db.js";

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  const [columns] = await db.query("SHOW COLUMNS FROM dining_areas");
  const existing = new Set(columns.map((column) => column.Field));
  for (const [name, definition] of [
    ["price_amount", "DECIMAL(12,2) NULL"],
    ["price_currency", "CHAR(3) NULL"],
    ["pricing_unit", "VARCHAR(32) NULL"],
  ]) {
    if (!existing.has(name)) {
      await db.query(`ALTER TABLE dining_areas ADD COLUMN ${name} ${definition}`);
    }
  }
  console.log(`Dining pricing schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
