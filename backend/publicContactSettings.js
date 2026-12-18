import { Router } from "express";
import db from "./config/db.js";

export const contactCardDefaults = {
  locationTitleEn: "Franci.T Hills Peninsula",
  locationTitleVi: "Bán đảo Franci.T Hills",
  locationDescriptionEn: "25 minutes from the international airport with private resort transfers available upon request.",
  locationDescriptionVi: "Cách sân bay quốc tế 25 phút di chuyển; hỗ trợ đưa đón xe riêng theo lịch hẹn của Quý khách.",
  conciergeDescriptionEn: "Direct assistance for tee times, villa stays, private dining, and tailored island itineraries.",
  conciergeDescriptionVi: "Hỗ trợ trực tiếp đặt tee time, biệt thự nghỉ dưỡng, tiệc riêng và lịch trình cá nhân hóa.",
  operatingHours: "05:30 – 22:00",
  hoursDescriptionEn: "Championship Golf & Academy: 05:30 – 18:30 · Wellness Spa & Fine Dining: 06:00 – 22:00.",
  hoursDescriptionVi: "Sân Golf & Học viện: 05:30 – 18:30 · Wellness Spa & Ẩm thực: 06:00 – 22:00 hằng ngày.",
};

export const defaultContactPhone = "+84 28 3899 6868";
const settingKey = "public_contact_cards";

export function normalizeContactCards(value) {
  let parsed = value;
  if (typeof parsed === "string") {
    try { parsed = JSON.parse(parsed); } catch { parsed = null; }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ...contactCardDefaults };
  return Object.fromEntries(Object.entries(contactCardDefaults).map(([key, fallback]) => [
    key,
    typeof parsed[key] === "string" ? parsed[key] : fallback,
  ]));
}

export function validContactCards(value) {
  return value && typeof value === "object" && !Array.isArray(value)
    && Object.keys(contactCardDefaults).every((key) => {
      const content = value[key];
      return typeof content === "string" && content.trim().length > 0 && content.trim().length <= 500;
    });
}

export async function readContactCards(connection = db) {
  const [[row]] = await connection.query("SELECT setting_value AS value FROM system_settings WHERE setting_key = ?", [settingKey]);
  return normalizeContactCards(row?.value);
}

export async function saveContactCards(connection, value) {
  await connection.execute(`INSERT INTO system_settings (setting_key, setting_value) VALUES (?, ?)
    ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = CURRENT_TIMESTAMP`,
  [settingKey, JSON.stringify(Object.fromEntries(Object.keys(contactCardDefaults).map((key) => [key, value[key].trim()]))) ]);
}

const router = Router();
router.get("/contact", async (_req, res) => {
  try {
    const [propertyRows, cards] = await Promise.all([
      db.query("SELECT contact_phone AS contactPhone, contact_email AS contactEmail FROM property_settings WHERE id = 1").then(([rows]) => rows),
      readContactCards(),
    ]);
    const property = propertyRows[0];
    res.set("Cache-Control", "no-store");
    res.json({
      contactPhone: property ? (property.contactPhone || "") : defaultContactPhone,
      contactEmail: property ? (property.contactEmail || "") : "concierge@francithills.com",
      cards,
    });
  } catch (error) {
    console.error("Public contact settings error:", error.message);
    res.status(500).json({ message: "Contact information unavailable." });
  }
});

export default router;
