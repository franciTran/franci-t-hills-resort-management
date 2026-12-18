import { Router } from "express";
import db from "./config/db.js";
import { listAvailableRooms } from "./stayAvailability.js";

const router = Router();
const queries = {
  rooms: `SELECT t.id, t.code, t.name, t.name_vi AS nameVI, t.category AS type, t.area_name AS area,
    t.capacity AS guests, t.size_square_meters AS size, t.image_url AS image, t.description,
    t.description_vi AS descriptionVI, r.amount AS rateAmount, r.currency AS rateCurrency
    FROM room_types t LEFT JOIN (
      SELECT room_type_id, amount, currency,
        ROW_NUMBER() OVER (PARTITION BY room_type_id ORDER BY starts_on DESC, id DESC) AS rn
      FROM room_rates
      WHERE CURRENT_DATE() BETWEEN starts_on AND ends_on
    ) r ON r.room_type_id = t.id AND r.rn = 1
    WHERE t.is_active = 1 ORDER BY (r.amount IS NULL), r.amount, t.id`,
  wellness: `SELECT s.id, s.name, s.name_vi AS nameVI, s.category, s.duration_minutes AS durationMinutes,
    s.description, s.description_vi AS descriptionVI, s.icon_key AS icon,
    r.amount AS rateAmount, r.currency AS rateCurrency
    FROM wellness_services s LEFT JOIN (
      SELECT service_id, amount, currency,
        ROW_NUMBER() OVER (PARTITION BY service_id ORDER BY starts_on DESC, id DESC) AS rn
      FROM wellness_rates
      WHERE CURRENT_DATE() BETWEEN starts_on AND ends_on
    ) r ON r.service_id = s.id AND r.rn = 1
    WHERE s.is_active = 1 ORDER BY (r.amount IS NULL), r.amount, s.id`,
  dining: "SELECT id, name, name_vi AS nameVI, subtitle, subtitle_vi AS subtitleVI, description, description_vi AS descriptionVI, min_party_size AS minPartySize, max_party_size AS maxPartySize, icon_key AS icon, price_amount AS priceAmount, price_currency AS priceCurrency, pricing_unit AS pricingUnit FROM dining_areas WHERE is_active = 1 ORDER BY id",
  experiences: "SELECT id, code, name, name_vi AS nameVI, category, description, description_vi AS descriptionVI, duration_minutes AS durationMinutes, image_url AS image, price_amount AS priceAmount, price_currency AS priceCurrency, pricing_unit AS pricingUnit FROM leisure_experiences WHERE is_active = 1 ORDER BY (price_amount IS NULL), price_amount, id",
  academy: "SELECT id, name, name_vi AS nameVI, description, description_vi AS descriptionVI, duration_minutes AS durationMinutes, price_amount AS priceAmount, price_currency AS priceCurrency, pricing_unit AS pricingUnit FROM academy_programs WHERE is_active = 1 ORDER BY (price_amount IS NULL), price_amount, id",
  offers: "SELECT id, code, title, description, category, starts_at AS startsAt, ends_at AS endsAt FROM offers WHERE status = 'active' AND (starts_at IS NULL OR starts_at <= NOW()) AND (ends_at IS NULL OR ends_at > NOW()) ORDER BY starts_at DESC, id DESC",
};

router.get("/stay/rooms", async (req, res) => {
  const code = req.query.roomTypeCode;
  if (typeof code !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(code) || code.length > 80) {
    return res.status(400).json({ message: "Choose a valid room category." });
  }
  try {
    const [[type]] = await db.execute("SELECT id FROM room_types WHERE code = ? AND is_active = 1", [code]);
    if (!type) return res.status(404).json({ message: "Room category unavailable." });
    const [rooms] = await db.execute("SELECT id, room_number AS code FROM rooms WHERE room_type_id = ? AND status = 'active' ORDER BY room_number", [type.id]);
    res.json(rooms);
  } catch (error) {
    console.error("Stay room catalog:", error.message);
    res.status(500).json({ message: "Room list unavailable." });
  }
});

router.get("/stay/availability", async (req, res) => {
  const { roomTypeCode, arrival, departure } = req.query;
  const validDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  };
  if (typeof roomTypeCode !== "string" || !validDate(arrival) || !validDate(departure)
    || arrival < new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" }) || departure <= arrival) {
    return res.status(400).json({ message: "Choose a room category and valid future stay dates." });
  }
  try {
    const [[roomType]] = await db.execute("SELECT id FROM room_types WHERE code = ? AND is_active = 1", [roomTypeCode]);
    if (!roomType) return res.status(404).json({ message: "Room category unavailable." });
    const rooms = await listAvailableRooms(db, roomType.id, arrival, departure);
    res.json({ available: rooms.length, rooms });
  } catch (error) { console.error("Stay availability:", error.message); res.status(500).json({ message: "Room availability unavailable." }); }
});

router.get("/inventory-addons", async (req, res) => {
  const category = typeof req.query.category === "string" && req.query.category.trim() ? req.query.category.trim() : null;
  if (category && category.length > 80) return res.status(400).json({ message: "Invalid category." });
  try {
    const [rows] = await db.execute(
      `SELECT i.id, i.sku, i.name, i.category, i.unit, COALESCE(SUM(m.quantity_delta), 0) AS balance
       FROM inventory_items i
       LEFT JOIN inventory_movements m ON m.item_id = i.id
       WHERE (? IS NULL OR i.category = ?)
       GROUP BY i.id, i.sku, i.name, i.category, i.unit
       HAVING balance > 0
       ORDER BY i.category, i.name`,
      [category, category]
    );
    res.json(rows);
  } catch (error) {
    console.error("Inventory addons error:", error.message);
    res.status(500).json({ message: "Inventory items unavailable." });
  }
});

router.get("/:resource", async (req, res) => {
  const query = queries[req.params.resource];
  if (!query) return res.status(404).json({ message: "Unknown catalog" });
  try {
    const [rows] = await db.query(query);
    res.json(rows);
  } catch (error) {
    console.error("Catalog error:", error.message);
    res.status(500).json({ message: "Catalog temporarily unavailable" });
  }
});

export default router;
