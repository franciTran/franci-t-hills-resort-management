import { Router } from "express";
import db from "./config/db.js";
import { notifyActiveStaff } from "./adminNotificationHelper.js";

const router = Router();
const allowedTypes = ["Accommodation", "Golf", "Wellness", "Dining", "Events", "Other"];

router.post("/", async (req, res) => {
  const { firstName, lastName, email, phone, inquiryType, preferredDate, message } = req.body || {};
  if (typeof firstName !== "string" || !firstName.trim() || firstName.length > 100 || typeof lastName !== "string" || !lastName.trim() || lastName.length > 100 || typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !allowedTypes.includes(inquiryType) || typeof message !== "string" || !message.trim() || message.length > 10000 || (phone && (typeof phone !== "string" || phone.length > 30)) || (preferredDate && !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate))) {
    return res.status(400).json({ message: "Please check the inquiry details." });
  }
  try {
    const [result] = await db.execute(
      "INSERT INTO inquiries (first_name, last_name, email, phone, inquiry_type, preferred_date, message) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [firstName.trim(), lastName.trim(), email.trim().toLowerCase(), phone?.trim() || null, inquiryType, preferredDate || null, message.trim()]
    );
    await notifyActiveStaff(
      db,
      "Yêu cầu liên hệ mới / New inquiry",
      `${firstName.trim()} ${lastName.trim()} (${email.trim().toLowerCase()}) — ${inquiryType}`
    );
    res.status(201).json({ id: result.insertId, status: "new" });
  } catch (error) {
    console.error("Inquiry error:", error.message);
    res.status(500).json({ message: "Could not send your inquiry." });
  }
});

export default router;
