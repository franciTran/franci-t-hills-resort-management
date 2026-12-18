import { Router } from "express";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";

const router = Router();
router.use(requireAdmin);

const text = (value, max) => typeof value === "string" && value.trim() && value.trim().length <= max ? value.trim() : null;
const money = (value) => /^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(String(value)) ? String(value) : null;
const quantity = (value) => /^-?(0|[1-9]\d{0,8})(\.\d{1,3})?$/.test(String(value)) && Number(value) !== 0 ? String(value) : null;
const id = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;

router.get("/inventory/locations", async (_req, res) => {
  try { const [rows] = await db.query("SELECT id, name, department FROM inventory_locations ORDER BY name"); res.json(rows); }
  catch (error) { console.error("Locations error:", error.message); res.status(500).json({ message: "Locations unavailable." }); }
});

router.post("/inventory/locations", async (req, res) => {
  const name = text(req.body?.name, 150);
  const department = text(req.body?.department, 80);
  if (!name || !department) return res.status(400).json({ message: "Enter a location and department." });
  try { const [result] = await db.execute("INSERT INTO inventory_locations (name, department) VALUES (?, ?)", [name, department]); res.status(201).json({ id: result.insertId }); }
  catch (error) { res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({ message: error.code === "ER_DUP_ENTRY" ? "Location already exists." : "Could not save location." }); }
});

router.post("/inventory/items", async (req, res) => {
  const sku = text(req.body?.sku, 60);
  const name = text(req.body?.name, 150);
  const unit = text(req.body?.unit, 30);
  const category = req.body?.category ? text(req.body.category, 80) : null;
  const minimum = req.body?.minimumQuantity === "" || req.body?.minimumQuantity == null ? null : String(req.body.minimumQuantity);
  if (!sku || !name || !unit || (req.body?.category && !category)
    || (minimum !== null && !/^(0|[1-9]\d{0,8})(\.\d{1,3})?$/.test(minimum))) {
    return res.status(400).json({ message: "Check the inventory item." });
  }
  try {
    const [result] = await db.execute("INSERT INTO inventory_items (sku, name, category, unit, minimum_quantity) VALUES (?, ?, ?, ?, ?)", [sku, name, category, unit, minimum]);
    res.status(201).json({ id: result.insertId });
  } catch (error) { res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({ message: error.code === "ER_DUP_ENTRY" ? "SKU already exists." : "Could not save item." }); }
});

router.get("/inventory/movements", async (_req, res) => {
  try {
    const [rows] = await db.query(`SELECT m.id, i.sku, i.name AS item, l.name AS location,
      m.quantity_delta AS quantityDelta, m.reason, m.unit_cost AS unitCost,
      m.currency, a.display_name AS actor, m.recorded_at AS recordedAt
      FROM inventory_movements m JOIN inventory_items i ON i.id = m.item_id
      JOIN inventory_locations l ON l.id = m.location_id
      LEFT JOIN accounts a ON a.id = m.actor_id ORDER BY m.recorded_at DESC, m.id DESC LIMIT 200`);
    res.json(rows);
  } catch (error) { console.error("Stock movements error:", error.message); res.status(500).json({ message: "Movements unavailable." }); }
});

router.post("/inventory/movements", async (req, res) => {
  const itemId = id(req.body?.itemId);
  const locationId = id(req.body?.locationId);
  const delta = quantity(req.body?.quantityDelta);
  const reason = text(req.body?.reason, 200);
  const cost = req.body?.unitCost === "" || req.body?.unitCost == null ? null : money(req.body.unitCost);
  const currency = req.body?.currency === "" || req.body?.currency == null ? null : text(req.body.currency, 3);
  if (!itemId || !locationId || !delta || !reason || (req.body?.unitCost != null && req.body.unitCost !== "" && cost === null)
    || (cost === null) !== (currency === null) || (currency && !/^[A-Z]{3}$/.test(currency))) {
    return res.status(400).json({ message: "Check the item, location, quantity, reason and cost." });
  }
  let connection;
  let committed = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [[item]] = await connection.execute("SELECT id FROM inventory_items WHERE id = ? FOR UPDATE", [itemId]);
    const [[location]] = await connection.execute("SELECT id FROM inventory_locations WHERE id = ?", [locationId]);
    if (!item || !location) return res.status(404).json({ message: "Item or location not found." });
    const [[{ balance }]] = await connection.execute("SELECT COALESCE(SUM(quantity_delta), 0) AS balance FROM inventory_movements WHERE item_id = ? AND location_id = ?", [itemId, locationId]);
    if (Math.round(Number(balance) * 1000) + Math.round(Number(delta) * 1000) < 0) return res.status(409).json({ message: "This movement would create a negative stock balance." });
    const [result] = await connection.execute("INSERT INTO inventory_movements (item_id, location_id, quantity_delta, reason, unit_cost, currency, actor_id) VALUES (?, ?, ?, ?, ?, ?, ?)", [itemId, locationId, delta, reason, cost, currency, req.admin.id]);
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'inventory.movement', 'inventory_movements', ?, ?)", [req.admin.id, String(result.insertId), JSON.stringify({ itemId, locationId, quantityDelta: delta, reason })]);
    await connection.commit(); committed = true;
    res.status(201).json({ id: result.insertId });
  } catch (error) { console.error("Stock movement error:", error.message); res.status(500).json({ message: "Could not record movement." }); }
  finally { if (connection) { try { if (!committed) await connection.rollback(); } finally { connection.release(); } } }
});

router.post("/expenses", async (req, res) => {
  const department = text(req.body?.department, 80);
  const description = text(req.body?.description, 255);
  const amount = money(req.body?.amount);
  const currency = text(req.body?.currency, 3);
  const incurredOn = req.body?.incurredOn;
  const dateValid = typeof incurredOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(incurredOn)
    && !Number.isNaN(Date.parse(`${incurredOn}T00:00:00Z`))
    && new Date(`${incurredOn}T00:00:00Z`).toISOString().slice(0, 10) === incurredOn;
  if (!department || !description || amount === null || !currency || !/^[A-Z]{3}$/.test(currency) || !dateValid) {
    return res.status(400).json({ message: "Check the expense details." });
  }
  try {
    const connection = await db.getConnection();
    let committed = false;
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute("INSERT INTO expenses (department, description, amount, currency, incurred_on, created_by) VALUES (?, ?, ?, ?, ?, ?)", [department, description, amount, currency, incurredOn, req.admin.id]);
      await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'expense.created', 'expenses', ?, ?)", [req.admin.id, String(result.insertId), JSON.stringify({ department, amount, currency, incurredOn })]);
      await connection.commit(); committed = true;
      res.status(201).json({ id: result.insertId, status: "pending" });
    } finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
  } catch (error) { console.error("Expense error:", error.message); res.status(500).json({ message: "Could not record expense." }); }
});

export default router;
