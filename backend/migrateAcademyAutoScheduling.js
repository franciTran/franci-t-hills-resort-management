import db from "./config/db.js";

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  const [[{ existing }]] = await db.query(`SELECT COUNT(*) AS existing FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'staff_profiles' AND column_name = 'academy_auto_schedule'`);
  if (!existing) await db.query("ALTER TABLE staff_profiles ADD COLUMN academy_auto_schedule BOOLEAN NOT NULL DEFAULT FALSE");
  console.log(`Academy auto scheduling schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
