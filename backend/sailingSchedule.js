import { Router } from "express";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";
import { sailingLocalNow } from "./sailingClock.js";

export const publicSailingSchedule = Router();
export const adminSailingSchedule = Router();
adminSailingSchedule.use(requireAdmin);

const validDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const validTime = (value) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

publicSailingSchedule.get("/slots", async (req, res) => {
  if (!validDate(req.query.date)) return res.status(400).json({ message: "Choose a valid date." });
  try {
    const localNow = await sailingLocalNow();
    const [rows] = await db.execute(`SELECT s.id, DATE_FORMAT(s.departs_at, '%H:%i') AS departsAt,
      DATE_FORMAT(s.returns_at, '%H:%i') AS returnsAt, s.capacity,
      s.capacity - COALESCE(SUM(CASE WHEN b.status IN ('requested','confirmed') THEN b.passenger_count ELSE 0 END), 0) AS remaining
      FROM sailing_daily_slots s JOIN leisure_experiences e ON e.id = s.experience_id
      LEFT JOIN leisure_bookings b ON b.sailing_slot_id = s.id AND DATE(b.preferred_at) = ?
      WHERE e.code = 'sunset-sailing' AND e.is_active = 1 AND e.pricing_unit = 'per_person' AND s.is_active = 1
        AND ? BETWEEN s.starts_on AND s.ends_on AND TIMESTAMP(?, s.departs_at) > ?
      GROUP BY s.id ORDER BY s.departs_at`, [req.query.date, req.query.date, req.query.date, localNow]);
    res.json(rows.map((row) => ({ ...row, remaining: Number(row.remaining) })));
  } catch (error) { console.error("Sailing slots:", error.message); res.status(500).json({ message: "Sailing schedule unavailable." }); }
});

adminSailingSchedule.get("/slots", async (_req, res) => {
  try {
    const [rows] = await db.query(`SELECT id, DATE_FORMAT(starts_on, '%Y-%m-%d') AS startsOn,
      DATE_FORMAT(ends_on, '%Y-%m-%d') AS endsOn, DATE_FORMAT(departs_at, '%H:%i') AS departsAt,
      DATE_FORMAT(returns_at, '%H:%i') AS returnsAt, capacity, is_active AS isActive
      FROM sailing_daily_slots ORDER BY starts_on, departs_at`);
    res.json(rows);
  } catch (error) { console.error("Admin sailing slots:", error.message); res.status(500).json({ message: "Sailing schedule unavailable." }); }
});

adminSailingSchedule.get("/voyages", async (req, res) => {
  if (!validDate(req.query.date)) return res.status(400).json({ message: "Choose a valid date." });
  try {
    const localNow = await sailingLocalNow();
    const [rows] = await db.execute(`SELECT s.id, DATE_FORMAT(s.departs_at, '%H:%i') AS departsAt,
      DATE_FORMAT(s.returns_at, '%H:%i') AS returnsAt, s.capacity,
      COALESCE(SUM(CASE WHEN b.status IN ('requested', 'confirmed') THEN b.passenger_count ELSE 0 END), 0) AS reserved,
      COALESCE(SUM(CASE WHEN b.status = 'confirmed' THEN b.passenger_count ELSE 0 END), 0) AS confirmed,
      CASE WHEN TIMESTAMP(?, s.returns_at) <= ? THEN 'returned'
        WHEN TIMESTAMP(?, s.departs_at) <= ? THEN 'underway' ELSE 'scheduled' END AS phase
      FROM sailing_daily_slots s JOIN leisure_experiences e ON e.id = s.experience_id
      LEFT JOIN leisure_bookings b ON b.sailing_slot_id = s.id AND DATE(b.preferred_at) = ?
      WHERE e.code = 'sunset-sailing' AND s.is_active = 1 AND ? BETWEEN s.starts_on AND s.ends_on
      GROUP BY s.id ORDER BY s.departs_at`, [req.query.date, localNow, req.query.date, localNow, req.query.date, req.query.date]);
    res.json(rows.map((row) => ({ ...row, capacity: Number(row.capacity), reserved: Number(row.reserved), confirmed: Number(row.confirmed) })));
  } catch (error) { console.error("Admin sailing voyages:", error.message); res.status(500).json({ message: "Voyages unavailable." }); }
});

adminSailingSchedule.post("/slots", async (req, res) => {
  const { startsOn, endsOn, departsAt, returnsAt } = req.body || {};
  const capacity = Number(req.body?.capacity);
  if (!validDate(startsOn) || !validDate(endsOn) || endsOn < startsOn || !validTime(departsAt)
    || !validTime(returnsAt) || returnsAt <= departsAt || !Number.isInteger(capacity) || capacity < 1 || capacity > 500) {
    return res.status(400).json({ message: "Enter a valid date range, departure, return and seat capacity." });
  }
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [[experience]] = await connection.query("SELECT id FROM leisure_experiences WHERE code = 'sunset-sailing' FOR UPDATE");
    if (!experience) { await connection.rollback(); return res.status(404).json({ message: "Sailing experience unavailable." }); }
    const [[overlap]] = await connection.execute(`SELECT id FROM sailing_daily_slots WHERE experience_id = ? AND is_active = 1
      AND starts_on <= ? AND ends_on >= ? LIMIT 1`, [experience.id, endsOn, startsOn]);
    if (overlap) { await connection.rollback(); return res.status(409).json({ message: "Only one sailing is allowed per day. This date range already has a trip." }); }
    const [result] = await connection.execute(`INSERT INTO sailing_daily_slots
      (experience_id, starts_on, ends_on, departs_at, returns_at, capacity) VALUES (?, ?, ?, ?, ?, ?)`,
    [experience.id, startsOn, endsOn, `${departsAt}:00`, `${returnsAt}:00`, capacity]);
    await connection.commit();
    res.status(201).json({ id: result.insertId });
  } catch (error) { await connection.rollback(); console.error("Add sailing slot:", error.message); res.status(500).json({ message: "Could not add sailing slot." }); }
  finally { connection.release(); }
});
