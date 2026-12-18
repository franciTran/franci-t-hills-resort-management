import "dotenv/config";
import db from "./config/db.js";

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }
  const [cols] = await db.query("SHOW COLUMNS FROM invoices");
  const existing = new Set(cols.map((col) => col.Field));
  for (const [name, definition] of [
    ["service_charge_percent", "DECIMAL(5,2) NOT NULL DEFAULT 0.00"],
    ["service_charge_amount", "DECIMAL(12,2) NOT NULL DEFAULT 0.00"],
    ["tax_percent", "DECIMAL(5,2) NOT NULL DEFAULT 0.00"],
    ["tax_amount", "DECIMAL(12,2) NOT NULL DEFAULT 0.00"],
  ]) {
    if (!existing.has(name)) {
      await db.query(`ALTER TABLE invoices ADD COLUMN ${name} ${definition}`);
    }
  }
  const [[chk]] = await db.query(
    `SELECT CHECK_CLAUSE AS clause FROM information_schema.CHECK_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = 'chk_invoice_discount' LIMIT 1`
  );
  if (chk && !chk.clause.includes("tax_amount")) {
    await db.query("ALTER TABLE invoices DROP CHECK chk_invoice_discount");
    await db.query(`ALTER TABLE invoices ADD CONSTRAINT chk_invoice_discount CHECK (
      gross_amount >= 0
      AND discount_percent BETWEEN 0 AND 100
      AND discount_amount >= 0
      AND service_charge_percent BETWEEN 0 AND 100
      AND service_charge_amount >= 0
      AND tax_percent BETWEEN 0 AND 100
      AND tax_amount >= 0
      AND total_amount = (gross_amount - discount_amount + service_charge_amount + tax_amount)
    )`);
  }
  const [lineChecks] = await db.query(`SELECT cc.CONSTRAINT_NAME AS name, cc.CHECK_CLAUSE AS clause
    FROM information_schema.CHECK_CONSTRAINTS cc
    JOIN information_schema.TABLE_CONSTRAINTS tc
      ON tc.CONSTRAINT_SCHEMA = cc.CONSTRAINT_SCHEMA AND tc.CONSTRAINT_NAME = cc.CONSTRAINT_NAME
    WHERE tc.TABLE_SCHEMA = DATABASE() AND tc.TABLE_NAME = 'invoice_lines'`);
  for (const check of lineChecks) {
    if (/`?(unit_amount|amount)`?\s*>=\s*0/.test(check.clause)) {
      if (!/^[a-zA-Z0-9_]+$/.test(check.name)) throw new Error("Unexpected invoice constraint name.");
      await db.query(`ALTER TABLE invoice_lines DROP CHECK \`${check.name}\``);
    }
  }
  console.log(`Invoice tax schema ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
