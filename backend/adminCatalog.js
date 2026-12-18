import { Router } from "express";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";

const router = Router();
router.use(requireAdmin);

const field = (column, type = "text", max = 150, required = false) => ({ column, type, max, required });
const common = {
  name: field("name", "text", 150, true),
  nameVI: field("name_vi"),
  description: field("description", "text", 5000),
  descriptionVI: field("description_vi", "text", 5000),
  isActive: field("is_active", "boolean"),
};
const price = {
  priceAmount: field("price_amount", "money"),
  priceCurrency: field("price_currency", "currency"),
  pricingUnit: field("pricing_unit", "text", 24),
};
const catalogs = {
  "room-types": {
    table: "room_types", key: "id", createKey: "code", fields: {
      code: field("code", "text", 60, true), ...common,
      category: field("category", "text", 60), areaName: field("area_name", "text", 100),
      capacity: field("capacity", "integer", 255), size: field("size_square_meters", "money"),
      imageUrl: field("image_url", "text", 500),
    }, rate: { table: "room_rates", foreignKey: "room_type_id" },
  },
  "golf-courses": {
    table: "golf_courses", key: "id", createKey: "id", fields: {
      ...common, category: field("category", "text", 100),
      holes: field("holes", "integer", 255, true), par: field("par", "integer", 65535),
      roundMinutes: field("round_minutes", "integer", 600),
      yardage: field("yardage", "integer", 4294967295),
      imageUrl: field("image_url", "text", 500), isNightGolf: field("is_night_golf", "boolean"),
    }, rate: { table: "golf_rates", foreignKey: "course_id" },
  },
  "wellness-services": {
    table: "wellness_services", key: "id", fields: {
      ...common, category: field("category", "text", 80),
      durationMinutes: field("duration_minutes", "integer", 65535), iconKey: field("icon_key", "text", 60),
    }, rate: { table: "wellness_rates", foreignKey: "service_id" },
  },
  "dining-areas": {
    table: "dining_areas", key: "id", fields: {
      ...common, subtitle: field("subtitle"), subtitleVI: field("subtitle_vi"),
      minPartySize: field("min_party_size", "integer", 65535),
      maxPartySize: field("max_party_size", "integer", 65535), iconKey: field("icon_key", "text", 60),
      ...price,
    }, priceUnits: ["per_person", "per_table"],
  },
  "leisure-experiences": {
    table: "leisure_experiences", key: "id", createKey: "code", fields: {
      code: field("code", "text", 60, true), ...common,
      category: field("category", "text", 80), durationMinutes: field("duration_minutes", "integer", 65535),
      imageUrl: field("image_url", "text", 500), ...price,
    }, priceUnits: ["per_person", "per_charter"],
  },
  "academy-programs": {
    table: "academy_programs", key: "id", createKey: "id", fields: {
      ...common, durationMinutes: field("duration_minutes", "integer", 65535), ...price,
    }, priceUnits: ["per_learner_session"],
  },
  "golf-addons": {
    table: "golf_addons", key: "id", createKey: "id", fields: {
      name: field("name", "text", 150, true), nameVI: field("name_vi"),
      isActive: field("is_active", "boolean"), ...price,
    }, priceUnits: ["per_player", "per_cart", "per_set"],
  },
};

function normalize(value, spec) {
  if (spec.type === "boolean") return typeof value === "boolean" ? Number(value) : undefined;
  if (value === "" || value === null) return spec.required ? undefined : null;
  if (spec.type === "integer") {
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 && number <= spec.max ? number : undefined;
  }
  if (spec.type === "money") {
    const amount = String(value);
    return /^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(amount) ? amount : undefined;
  }
  if (spec.type === "currency") return typeof value === "string" && /^[A-Z]{3}$/.test(value) ? value : undefined;
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= spec.max
    ? value.trim() : undefined;
}

function parseFields(body, config, creating) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const entries = Object.entries(body);
  if (!entries.length || entries.some(([key]) => !config.fields[key] && !(creating && key === "id" && config.createKey === "id"))) return null;
  const result = {};
  for (const [name, spec] of Object.entries(config.fields)) {
    if (creating && spec.required && !(name in body)) return null;
    if (!(name in body)) continue;
    const value = normalize(body[name], spec);
    if (value === undefined || (value === null && spec.required)) return null;
    result[spec.column] = value;
  }
  if (creating && config.createKey === "id") {
    const id = normalize(body.id, field("id", "text", 60, true));
    if (!id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return null;
    result.id = id;
  }
  if (creating && config.createKey === "code" && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result.code || "")) return null;
  if (config.priceUnits && ["price_amount", "price_currency", "pricing_unit"].some((column) => column in result)) {
    const amount = result.price_amount ?? null;
    const currency = result.price_currency ?? null;
    const unit = result.pricing_unit ?? null;
    if ((amount === null) !== (currency === null) || (amount === null) !== (unit === null)
      || (unit !== null && !config.priceUnits.includes(unit))) return null;
  }
  return result;
}

const keyValue = (value, config) => config.createKey === "id" || config.table === "golf_courses" || config.table === "academy_programs" || config.table === "golf_addons"
  ? (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : null)
  : (Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null);

router.get("/:resource", async (req, res) => {
  const config = catalogs[req.params.resource];
  if (!config) return res.status(404).json({ message: "Unknown catalog." });
  const columns = Object.entries(config.fields).map(([alias, spec]) => `c.${spec.column} AS ${alias}`);
  const rate = config.rate;
  const rateColumns = rate ? ", r.amount AS rateAmount, r.currency AS rateCurrency, DATE_FORMAT(r.starts_on, '%Y-%m-%d') AS rateStartsOn, DATE_FORMAT(r.ends_on, '%Y-%m-%d') AS rateEndsOn" : "";
  const join = rate ? ` LEFT JOIN (SELECT ${rate.foreignKey}, amount, currency, starts_on, ends_on, ROW_NUMBER() OVER (PARTITION BY ${rate.foreignKey} ORDER BY starts_on DESC, id DESC) AS rn FROM ${rate.table} WHERE CURRENT_DATE() BETWEEN starts_on AND ends_on) r ON r.${rate.foreignKey} = c.${config.key} AND r.rn = 1` : "";
  try {
    const [rows] = await db.query(`SELECT c.${config.key} AS id, ${columns.join(", ")}${rateColumns} FROM ${config.table} c${join} ORDER BY c.${config.key}`);
    res.json(rows);
  } catch (error) {
    console.error("Admin catalog list error:", error.message);
    res.status(500).json({ message: "Catalog unavailable." });
  }
});

router.post("/:resource", async (req, res) => {
  const config = catalogs[req.params.resource];
  if (!config) return res.status(404).json({ message: "Unknown catalog." });
  const values = parseFields(req.body, config, true);
  if (!values) return res.status(400).json({ message: "Check the catalog details." });
  const columns = Object.keys(values);
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(`INSERT INTO ${config.table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, Object.values(values));
    const id = result.insertId || values.id;
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'catalog.created', ?, ?, ?)", [req.admin.id, config.table, String(id), JSON.stringify(values)]);
    await connection.commit();
    committed = true;
    res.status(201).json({ id });
  } catch (error) {
    res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({ message: error.code === "ER_DUP_ENTRY" ? "This catalog entry already exists." : "Could not create catalog entry." });
  } finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

router.patch("/:resource/:id", async (req, res) => {
  const config = catalogs[req.params.resource];
  if (!config) return res.status(404).json({ message: "Unknown catalog." });
  const id = keyValue(req.params.id, config);
  const values = parseFields(req.body, config, false);
  if (!id || !values || (config.createKey && config.fields[config.createKey] && config.fields[config.createKey].column in values)) return res.status(400).json({ message: "Check the catalog details." });
  const columns = Object.keys(values);
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[before]] = await connection.execute(`SELECT ${columns.join(", ")} FROM ${config.table} WHERE ${config.key} = ? FOR UPDATE`, [id]);
    if (!before) return res.status(404).json({ message: "Catalog entry not found." });
    if (config.priceUnits && ["price_amount", "price_currency", "pricing_unit"].some((column) => column in values)) {
      const next = { ...before, ...values };
      if ((next.price_amount == null) !== (next.price_currency == null)
        || (next.price_amount == null) !== (next.pricing_unit == null)
        || (next.pricing_unit != null && !config.priceUnits.includes(next.pricing_unit))) {
        return res.status(400).json({ message: "Enter a complete price, currency and pricing unit." });
      }
    }
    await connection.execute(`UPDATE ${config.table} SET ${columns.map((column) => `${column} = ?`).join(", ")} WHERE ${config.key} = ?`, [...Object.values(values), id]);
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'catalog.updated', ?, ?, ?)", [req.admin.id, config.table, String(id), JSON.stringify({ before, after: values })]);
    await connection.commit();
    committed = true;
    res.json({ id });
  } catch (error) {
    res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({ message: error.code === "ER_DUP_ENTRY" ? "This name already exists." : "Could not update catalog entry." });
  } finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

const date = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

router.post("/:resource/:id/rates", async (req, res) => {
  const config = catalogs[req.params.resource];
  if (!config?.rate) return res.status(404).json({ message: "Unknown rate catalog." });
  const id = keyValue(req.params.id, config);
  const { startsOn, endsOn, amount, currency } = req.body || {};
  const normalizedAmount = normalize(amount, field("amount", "money"));
  if (!id || !date(startsOn) || !date(endsOn) || startsOn > endsOn || normalizedAmount == null
    || normalize(currency, field("currency", "currency")) === undefined) {
    return res.status(400).json({ message: "Check the effective dates, amount and currency." });
  }
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[parent]] = await connection.execute(`SELECT ${config.key} FROM ${config.table} WHERE ${config.key} = ? FOR UPDATE`, [id]);
    if (!parent) return res.status(404).json({ message: "Catalog entry not found." });
    const [[{ today }]] = await connection.query("SELECT DATE_FORMAT(CURRENT_DATE(), '%Y-%m-%d') AS today");
    if (startsOn < today) return res.status(400).json({ message: "New rates must start today or later." });
    const [overlapping] = await connection.execute(`SELECT id, DATE_FORMAT(starts_on, '%Y-%m-%d') AS startsOn FROM ${config.rate.table} WHERE ${config.rate.foreignKey} = ? AND starts_on <= ? AND ends_on >= ? ORDER BY starts_on FOR UPDATE`, [id, endsOn, startsOn]);
    const older = overlapping.filter((row) => row.startsOn < startsOn);
    if (overlapping.length !== older.length || older.length > 1) return res.status(409).json({ message: "Rate dates overlap an existing or scheduled rate." });
    if (older.length === 1) await connection.execute(`UPDATE ${config.rate.table} SET ends_on = DATE_SUB(?, INTERVAL 1 DAY) WHERE id = ?`, [startsOn, older[0].id]);
    const [result] = await connection.execute(`INSERT INTO ${config.rate.table} (${config.rate.foreignKey}, starts_on, ends_on, amount, currency) VALUES (?, ?, ?, ?, ?)`, [id, startsOn, endsOn, normalizedAmount, currency]);
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'rate.created', ?, ?, ?)", [req.admin.id, config.rate.table, String(result.insertId), JSON.stringify({ catalogId: id, startsOn, endsOn, amount: normalizedAmount, currency })]);
    await connection.commit();
    committed = true;
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error("Create catalog rate error:", error.message);
    res.status(500).json({ message: "Could not save rate." });
  } finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

export default router;
