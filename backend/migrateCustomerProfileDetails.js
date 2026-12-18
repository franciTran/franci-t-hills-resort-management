import "dotenv/config";
import db from "./config/db.js";

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  const [cols] = await db.query("SHOW COLUMNS FROM customer_profiles");
  const existing = new Set(cols.map((col) => col.Field));
  for (const [name, definition] of [
    ["date_of_birth", "DATE NULL"],
    ["city", "VARCHAR(120) NULL"],
    ["address", "VARCHAR(255) NULL"],
    ["preferences", "TEXT NULL"],
  ]) {
    if (!existing.has(name)) {
      await db.query(`ALTER TABLE customer_profiles ADD COLUMN ${name} ${definition}`);
    }
  }
  console.log(`Customer profile schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
