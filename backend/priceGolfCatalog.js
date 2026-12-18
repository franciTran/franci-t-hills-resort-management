import db from "./config/db.js";

// Proposed public guide prices in USD; a resort operator should approve them before taking payment.
const courseRates = [
  ["highland-championship", 300],
  ["lakeside", 220],
  ["valley", 200],
  ["forest", 250],
  ["executive", 95],
  ["night-golf", 120],
];
const addonRates = [
  ["caddie", 85, "per_player"],
  ["golf-cart", 55, "per_cart"],
  ["club-rental", 65, "per_set"],
];

const connection = await db.getConnection();
try {
  const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") throw new Error("Refusing to price another database.");

  const [columns] = await connection.query("SHOW COLUMNS FROM golf_addons");
  const priceColumns = ["price_amount", "price_currency", "pricing_unit"];
  const present = priceColumns.filter((name) => columns.some((column) => column.Field === name));
  if (present.length !== 0 && present.length !== priceColumns.length) throw new Error("Golf add-on pricing schema is incomplete.");

  const [[{ courseCount }]] = await connection.query("SELECT COUNT(*) AS courseCount FROM golf_courses");
  const [[{ addonCount }]] = await connection.query("SELECT COUNT(*) AS addonCount FROM golf_addons");
  const [[{ existingRates }]] = await connection.query("SELECT COUNT(*) AS existingRates FROM golf_rates");
  if (courseCount !== courseRates.length || addonCount !== addonRates.length || existingRates) {
    throw new Error("Golf catalog or rates differ from the expected empty pricing state; no changes made.");
  }
  if (present.length === priceColumns.length) {
    const [[{ configuredAddons }]] = await connection.query("SELECT COUNT(*) AS configuredAddons FROM golf_addons WHERE price_amount IS NOT NULL");
    if (configuredAddons) throw new Error("Golf add-on prices already exist; no changes made.");
  } else {
    await connection.query(`ALTER TABLE golf_addons
      ADD COLUMN price_amount DECIMAL(15,2) NULL,
      ADD COLUMN price_currency CHAR(3) NULL,
      ADD COLUMN pricing_unit VARCHAR(20) NULL,
      ADD CONSTRAINT chk_golf_addon_price CHECK (
        (price_amount IS NULL AND price_currency IS NULL AND pricing_unit IS NULL)
        OR (price_amount >= 0 AND price_currency IS NOT NULL AND pricing_unit IN ('per_player','per_cart','per_set'))
      )`);
  }

  await connection.beginTransaction();
  for (const [courseId, amount] of courseRates) {
    const [result] = await connection.execute(
      "INSERT INTO golf_rates (course_id, starts_on, ends_on, amount, currency) VALUES (?, CURRENT_DATE(), '2027-12-31', ?, 'USD')",
      [courseId, amount]
    );
    if (result.affectedRows !== 1) throw new Error(`Could not price ${courseId}.`);
  }
  for (const [addonId, amount, unit] of addonRates) {
    const [result] = await connection.execute(
      "UPDATE golf_addons SET price_amount = ?, price_currency = 'USD', pricing_unit = ? WHERE id = ? AND price_amount IS NULL",
      [amount, unit, addonId]
    );
    if (result.affectedRows !== 1) throw new Error(`Could not price ${addonId}.`);
  }
  await connection.commit();
  console.log("Saved proposed USD guide prices for 6 golf courses and 3 add-ons.");
} catch (error) {
  await connection.rollback();
  console.error(error.message);
  process.exitCode = 1;
} finally {
  connection.release();
  await db.end();
}
