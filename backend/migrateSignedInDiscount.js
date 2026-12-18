import db from "./config/db.js";

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  for (const [name, definition] of [
    ["gross_amount", "DECIMAL(15,2) NULL"],
    ["discount_percent", "DECIMAL(5,2) NOT NULL DEFAULT 0"],
    ["discount_amount", "DECIMAL(15,2) NOT NULL DEFAULT 0"],
  ]) {
    const [[{ count }]] = await db.execute(`SELECT COUNT(*) AS count FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = 'invoices' AND column_name = ?`, [name]);
    if (!count) await db.query(`ALTER TABLE invoices ADD COLUMN ${name} ${definition}`);
  }
  await db.query("UPDATE invoices SET gross_amount = total_amount WHERE gross_amount IS NULL");
  await db.query("ALTER TABLE invoices MODIFY COLUMN gross_amount DECIMAL(15,2) NOT NULL");
  const [[{ checkCount }]] = await db.query(`SELECT COUNT(*) AS checkCount FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE() AND table_name = 'invoices' AND constraint_name = 'chk_invoice_discount'`);
  if (!checkCount) await db.query(`ALTER TABLE invoices ADD CONSTRAINT chk_invoice_discount
    CHECK (gross_amount >= 0 AND discount_percent BETWEEN 0 AND 100
      AND discount_amount >= 0 AND total_amount = gross_amount - discount_amount)`);
  console.log(`Invoice discount columns ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
