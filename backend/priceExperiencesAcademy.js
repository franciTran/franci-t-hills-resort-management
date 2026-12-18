import db from "./config/db.js";

// Proposed USD guide prices; final itinerary, lesson format and payment require operator approval.
const experiences = [
  ["whiskey-fireside-tasting", 85, "per_person"],
  ["sunset-sailing", 50, "per_person"],
];
const programs = [
  ["putting", 95],
  ["short-game", 110],
  ["swing", 130],
  ["strategy", 160],
];

const connection = await db.getConnection();
try {
  const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") throw new Error("Refusing to price another database.");
  const [[{ experienceCount, programCount }]] = await connection.query(`SELECT
    (SELECT COUNT(*) FROM leisure_experiences) AS experienceCount,
    (SELECT COUNT(*) FROM academy_programs) AS programCount`);
  if (experienceCount !== experiences.length || programCount !== programs.length) throw new Error("Catalog differs from expected data; no changes made.");

  const tables = [
    ["leisure_experiences", "'per_person','per_charter'"],
    ["academy_programs", "'per_learner_session'"],
  ];
  const needsColumns = [];
  for (const [table, allowedUnits] of tables) {
    const [columns] = await connection.query(`SHOW COLUMNS FROM ${table}`);
    const priceColumns = ["price_amount", "price_currency", "pricing_unit"];
    const present = priceColumns.filter((name) => columns.some((column) => column.Field === name));
    if (present.length !== 0 && present.length !== priceColumns.length) throw new Error(`${table} has incomplete pricing columns.`);
    if (present.length === priceColumns.length) {
      const [[{ count }]] = await connection.query(`SELECT COUNT(*) AS count FROM ${table} WHERE price_amount IS NOT NULL`);
      if (count) throw new Error(`${table} already has prices; no changes made.`);
    } else needsColumns.push([table, allowedUnits]);
  }
  for (const [table, allowedUnits] of needsColumns) {
    await connection.query(`ALTER TABLE ${table}
        ADD COLUMN price_amount DECIMAL(15,2) NULL,
        ADD COLUMN price_currency CHAR(3) NULL,
        ADD COLUMN pricing_unit VARCHAR(24) NULL,
        ADD CONSTRAINT chk_${table}_price CHECK (
          (price_amount IS NULL AND price_currency IS NULL AND pricing_unit IS NULL)
          OR (price_amount >= 0 AND price_currency IS NOT NULL AND pricing_unit IN (${allowedUnits}))
        )`);
  }

  await connection.beginTransaction();
  for (const [code, amount, unit] of experiences) {
    const [result] = await connection.execute(
      "UPDATE leisure_experiences SET price_amount = ?, price_currency = 'USD', pricing_unit = ? WHERE code = ? AND price_amount IS NULL",
      [amount, unit, code]
    );
    if (result.affectedRows !== 1) throw new Error(`Experience not found: ${code}`);
  }
  for (const [id, amount] of programs) {
    const [result] = await connection.execute(
      "UPDATE academy_programs SET price_amount = ?, price_currency = 'USD', pricing_unit = 'per_learner_session' WHERE id = ? AND price_amount IS NULL",
      [amount, id]
    );
    if (result.affectedRows !== 1) throw new Error(`Academy program not found: ${id}`);
  }
  await connection.commit();
  console.log("Saved proposed USD guide prices for 2 experiences and 4 Academy programs.");
} catch (error) {
  await connection.rollback();
  console.error(error.message);
  process.exitCode = 1;
} finally {
  connection.release();
  await db.end();
}
