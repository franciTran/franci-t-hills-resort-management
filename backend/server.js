import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import db from "./config/db.js";
import customerAuth from "./customerAuth.js";
import catalog from "./catalog.js";
import reservations from "./reservations.js";
import customerServices from "./customerServices.js";
import inquiries from "./inquiries.js";
import adminAuth from "./adminAuth.js";
import adminData from "./adminData.js";
import adminBookingOperations from "./adminBookingOperations.js";
import adminStayOccupancy from "./adminStayOccupancy.js";
import adminStaff from "./adminStaff.js";
import { ensureGolfRoundSchema } from "./migrateGolfRounds.js";
import { ensureGolfOperationsSchema } from "./migrateGolfOperations.js";
import { ensureAcademyOperationsSchema } from "./migrateAcademyOperations.js";
import { ensureSailingSlotsSchema } from "./migrateSailingSlots.js";
import { ensureAdminPinSchema } from "./migrateAdminPin.js";
import { publicSailingSchedule, adminSailingSchedule } from "./sailingSchedule.js";
import adminGolfRounds from "./adminGolfRounds.js";
import adminAcademy from "./adminAcademy.js";
import adminCatalog from "./adminCatalog.js";
import adminGuestRelations from "./adminGuestRelations.js";
import adminOperations from "./adminOperations.js";
import adminNotifications from "./adminNotifications.js";
import adminLoyalty from "./adminLoyalty.js";
import adminBilling from "./adminBilling.js";
import staffActivation from "./staffActivation.js";
import passwordReset from "./passwordReset.js";
import { releaseDueRooms } from "./housekeeping.js";
import { aiChat, aiAdmin } from "./aiConcierge.js";
import { ensureAiConciergeSchema } from "./migrateAiConcierge.js";
import publicContactSettings from "./publicContactSettings.js";

dotenv.config();

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = new Set(
  [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    process.env.PUBLIC_APP_ORIGIN,
    ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : []),
  ]
    .map((origin) => String(origin || "").trim().replace(/\/$/, ""))
    .filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, "");
      if (allowedOrigins.has(normalized)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json());
app.use("/api/customer", customerAuth);
app.use("/api/catalog", catalog);
app.use("/api/catalog/sailing", publicSailingSchedule);
app.use("/api/customer/reservations", reservations);
app.use("/api/customer", customerServices);
app.use("/api/inquiries", inquiries);
app.use("/api/property", publicContactSettings);
app.use("/api/admin", adminAuth);
app.use("/api/admin/staff", adminStaff);
app.use("/api/admin/academy", adminAcademy);
app.use("/api/admin/catalog", adminCatalog);
app.use("/api/admin/sailing", adminSailingSchedule);
app.use("/api/admin/relations", adminGuestRelations);
app.use("/api/admin/operations", adminOperations);
app.use("/api/admin/notifications", adminNotifications);
app.use("/api/admin/loyalty", adminLoyalty);
app.use("/api/admin/billing", adminBilling);
app.use("/api/staff", staffActivation);
app.use("/api/password-reset", passwordReset);
app.use("/api/admin/data/reservations", adminBookingOperations);
app.use("/api/admin/data/reservations/golf", adminGolfRounds);
app.use("/api/admin/data/reservations/stay", adminStayOccupancy);
app.use("/api/admin/data", adminData);
app.use("/api/ai", aiChat);
app.use("/api/admin/ai", aiAdmin);

// Kiểm tra Backend
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "FRANCI.T Hills Backend API is running",
  });
});

// Kiểm tra kết nối MySQL
app.get("/api/health", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT DATABASE() AS databaseName");

    res.json({
      success: true,
      message: "MySQL connected successfully",
      database: rows[0].databaseName,
    });
  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      success: false,
      message: "MySQL connection failed",
    });
  }
});

app.get("/api/golf/courses", async (req, res) => {
  try {
    const [[rows], [facilities], [gallery], [holes]] = await Promise.all([
      db.query(`SELECT c.id, c.name, c.name_vi, c.category, c.holes, c.par, c.yardage, c.round_minutes,
        c.description, c.description_vi, c.image_url, c.is_night_golf,
        r.amount AS rate_amount, r.currency AS rate_currency
        FROM golf_courses c
        LEFT JOIN (
          SELECT course_id, amount, currency,
            ROW_NUMBER() OVER (PARTITION BY course_id ORDER BY starts_on DESC, id DESC) AS rn
          FROM golf_rates
          WHERE CURRENT_DATE() BETWEEN starts_on AND ends_on
        ) r ON r.course_id = c.id AND r.rn = 1
        WHERE c.is_active = 1
        ORDER BY FIELD(c.id, 'highland-championship', 'lakeside', 'valley', 'forest', 'executive', 'night-golf'), c.name`),
      db.query("SELECT course_id AS courseId, name FROM golf_facilities WHERE is_active = 1 AND course_id IS NOT NULL ORDER BY id"),
      db.query("SELECT course_id AS courseId, image_url AS src, alt_text AS alt FROM golf_course_gallery ORDER BY sort_order, id"),
      db.query("SELECT course_id AS courseId, hole_number AS number, par, yardage, layout_image_url AS image, description FROM golf_course_holes ORDER BY hole_number"),
    ]);
    res.json(rows.map((row) => ({
      id: row.id,
      slug: row.id,
      name: row.name,
      nameVI: row.name_vi,
      category: row.category,
      holes: row.holes,
      roundMinutes: row.round_minutes,
      par: row.par,
      yardage: row.yardage,
      formattedYardage: row.yardage === null ? null : new Intl.NumberFormat("en-US").format(row.yardage),
      description: row.description,
      descriptionVI: row.description_vi,
      image: row.image_url,
      isNightGolf: Boolean(row.is_night_golf),
      isActive: true,
      rateAmount: row.rate_amount,
      rateCurrency: row.rate_currency,
      facilities: facilities.filter((item) => item.courseId === row.id).map((item) => item.name),
      gallery: gallery.filter((item) => item.courseId === row.id),
      layout: holes.some((item) => item.courseId === row.id) ? { title: "Hole-by-hole layout", holes: holes.filter((item) => item.courseId === row.id) } : null,
    })));
  } catch (error) {
    console.error("Golf catalog error:", error.message);
    res.status(500).json({ error: "Golf catalog unavailable" });
  }
});

app.get("/api/golf/addons", async (_req, res) => {
  try {
    const [rows] = await db.query("SELECT id, name, name_vi AS nameVI, price_amount AS priceAmount, price_currency AS priceCurrency, pricing_unit AS pricingUnit FROM golf_addons WHERE is_active = 1 ORDER BY id");
    res.json(rows);
  } catch (error) {
    console.error("Golf add-ons error:", error.message);
    res.status(500).json({ message: "Golf add-ons unavailable" });
  }
});

app.get("/api/golf/tee-times", async (req, res) => {
  const { courseId, date, players = "1" } = req.query;
  const partySize = Number(players);
  if (typeof courseId !== "string" || typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || !Number.isInteger(partySize) || partySize < 1 || partySize > 8) {
    return res.status(400).json({ message: "Course, date and valid player count are required" });
  }
  try {
    const [rows] = await db.execute(
      `SELECT t.id, DATE_FORMAT(t.starts_at, '%H:%i') AS time, t.capacity,
        t.capacity - COALESCE(SUM(b.player_count), 0) AS remaining
       FROM tee_times t JOIN golf_courses c ON c.id = t.course_id AND c.is_active = 1
         LEFT JOIN golf_bookings b
         ON b.tee_time_id = t.id AND b.status = 'confirmed'
       WHERE t.course_id = ? AND DATE(t.starts_at) = ? AND t.starts_at > NOW()
         AND t.status = 'open'
       GROUP BY t.id HAVING remaining >= ? ORDER BY t.starts_at`,
      [courseId, date, partySize]
    );
    res.json(rows.map((row) => ({ ...row, remaining: Number(row.remaining) })));
  } catch (error) {
    console.error("Tee Time error:", error.message);
    res.status(500).json({ message: "Tee Times unavailable" });
  }
});

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== "test") {
  await ensureAdminPinSchema();
  await ensureGolfRoundSchema();
  await ensureGolfOperationsSchema();
  await ensureAcademyOperationsSchema();
  await ensureSailingSlotsSchema();
  await ensureAiConciergeSchema();
  app.listen(PORT, () => {
    console.log(`FRANCI.T Hills API running at http://localhost:${PORT}`);
  });
  const sweepHousekeeping = () => releaseDueRooms().catch((error) => console.error("Housekeeping timer:", error.message));
  void sweepHousekeeping();
  setInterval(sweepHousekeeping, 15_000).unref();
}

export default app;
