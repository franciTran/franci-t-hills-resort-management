import { Router } from "express";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";
import { readLoyaltyProgram } from "./loyaltyEngine.js";

const router = Router();
router.use(requireAdmin);
const positiveId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;
const label = (value, max) => typeof value === "string" && value.trim() && value.trim().length <= max ? value.trim() : null;
const code = (value) => typeof value === "string" && /^[A-Za-z0-9_-]{2,60}$/.test(value) ? value.toUpperCase() : null;
const dateTime = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? `${value.replace("T", " ")}:00` : null;

router.get("/program", async (_req, res) => {
  try { res.json(await readLoyaltyProgram(db)); }
  catch (error) { console.error("Loyalty program:", error.message); res.status(500).json({ message: "Loyalty program unavailable." }); }
});

router.put("/program", async (req, res) => {
  const currency = req.body?.currency;
  const amountPerPoint = String(req.body?.amountPerPoint ?? "");
  const tiers = req.body?.tiers;
  if (!/^[A-Z]{3}$/.test(currency) || !/^(?:[1-9]\d{0,12})(?:\.\d{1,2})?$/.test(amountPerPoint)
    || !Array.isArray(tiers) || !tiers.length || tiers.some((tier) => !positiveId(tier.tierId)
      || !/^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/.test(String(tier.minSpend)))) {
    return res.status(400).json({ message: "Configure a currency, amount per point and tier thresholds." });
  }
  const normalized = tiers.map((tier) => ({ tierId: positiveId(tier.tierId), minSpend: String(tier.minSpend) })).sort((a, b) => Number(a.minSpend) - Number(b.minSpend));
  if (Number(normalized[0].minSpend) !== 0 || new Set(normalized.map((tier) => tier.tierId)).size !== normalized.length
    || new Set(normalized.map((tier) => Math.round(Number(tier.minSpend) * 100))).size !== normalized.length) return res.status(400).json({ message: "Start at zero and use distinct tiers and thresholds." });
  try {
    const [known] = await db.query("SELECT id FROM membership_tiers");
    if (normalized.some((tier) => !known.some((row) => row.id === tier.tierId))) return res.status(400).json({ message: "Unknown membership tier." });
    const program = { currency, amountPerPoint, tiers: normalized };
    await db.execute(`INSERT INTO system_settings (setting_key, setting_value, updated_by) VALUES ('loyalty_program', ?, ?)
      ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by), updated_at = NOW()`, [JSON.stringify(program), req.admin.id]);
    res.json(program);
  } catch (error) { console.error("Save loyalty program:", error.message); res.status(500).json({ message: "Could not save loyalty program." }); }
});

router.get("/tiers", async (_req, res) => {
  try { const [rows] = await db.query("SELECT id, code, name, description FROM membership_tiers ORDER BY id"); res.json(rows); }
  catch (error) { console.error("Tier list:", error.message); res.status(500).json({ message: "Membership tiers unavailable." }); }
});

router.post("/tiers", async (req, res) => {
  const tierCode = code(req.body?.code);
  const name = label(req.body?.name, 100);
  const description = req.body?.description ? label(req.body.description, 10000) : null;
  if (!tierCode || tierCode.length > 40 || !name || (req.body?.description && !description)) return res.status(400).json({ message: "Check the tier details." });
  try {
    const [result] = await db.execute("INSERT INTO membership_tiers (code, name, description) VALUES (?, ?, ?)", [tierCode, name, description]);
    res.status(201).json({ id: result.insertId });
  } catch (error) { res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({ message: error.code === "ER_DUP_ENTRY" ? "Tier code already exists." : "Could not create tier." }); }
});

router.get("/benefits", async (_req, res) => {
  try {
    const [rows] = await db.query(`SELECT b.id, b.code, b.name, b.description,
      GROUP_CONCAT(tb.tier_id ORDER BY tb.tier_id) AS tierIds
      FROM membership_benefits b LEFT JOIN tier_benefits tb ON tb.benefit_id = b.id
      GROUP BY b.id ORDER BY b.id`);
    res.json(rows.map((row) => ({ ...row, tierIds: row.tierIds ? row.tierIds.split(",").map(Number) : [] })));
  } catch (error) { console.error("Benefit list:", error.message); res.status(500).json({ message: "Benefits unavailable." }); }
});

router.post("/benefits", async (req, res) => {
  const benefitCode = code(req.body?.code);
  const name = label(req.body?.name, 150);
  const description = label(req.body?.description, 10000);
  if (!benefitCode || !name || !description) return res.status(400).json({ message: "Enter the benefit code, name and verified terms." });
  try {
    const [result] = await db.execute("INSERT INTO membership_benefits (code, name, description) VALUES (?, ?, ?)", [benefitCode, name, description]);
    res.status(201).json({ id: result.insertId });
  } catch (error) { res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({ message: error.code === "ER_DUP_ENTRY" ? "Benefit code already exists." : "Could not save benefit." }); }
});

router.post("/tiers/:tierId/benefits", async (req, res) => {
  const tierId = positiveId(req.params.tierId);
  const benefitId = positiveId(req.body?.benefitId);
  if (!tierId || !benefitId) return res.status(400).json({ message: "Choose a tier and benefit." });
  try {
    const [result] = await db.execute("INSERT INTO tier_benefits (tier_id, benefit_id) VALUES (?, ?)", [tierId, benefitId]);
    res.status(201).json({ assigned: Boolean(result.affectedRows) });
  } catch (error) { res.status(error.code === "ER_DUP_ENTRY" ? 409 : error.code === "ER_NO_REFERENCED_ROW_2" ? 404 : 500).json({ message: error.code === "ER_DUP_ENTRY" ? "Benefit already assigned." : "Could not assign benefit." }); }
});

router.get("/customers/:id", async (req, res) => {
  const customerId = positiveId(req.params.id);
  if (!customerId) return res.status(400).json({ message: "Invalid customer ID." });
  try {
    const [[customer]] = await db.execute("SELECT a.id, a.display_name AS name, a.email FROM customer_profiles c JOIN accounts a ON a.id = c.account_id WHERE a.id = ?", [customerId]);
    if (!customer) return res.status(404).json({ message: "Customer not found." });
    const [[membership]] = await db.execute(`SELECT m.id, mt.name AS tier, mt.id AS tierId, DATE_FORMAT(m.starts_on, '%Y-%m-%d') AS startsOn
      FROM memberships m JOIN membership_tiers mt ON mt.id = m.tier_id WHERE m.customer_id = ? AND m.starts_on <= CURRENT_DATE()
      AND (m.ends_on IS NULL OR m.ends_on >= CURRENT_DATE()) ORDER BY m.starts_on DESC, m.id DESC LIMIT 1`, [customerId]);
    const [[{ points }]] = await db.execute(`SELECT COALESCE(SUM(pt.points_delta), 0) AS points FROM memberships m
      LEFT JOIN point_transactions pt ON pt.membership_id = m.id WHERE m.customer_id = ?`, [customerId]);
    const [history] = await db.execute(`SELECT pt.id, pt.points_delta AS pointsDelta, pt.reason, pt.created_at AS createdAt
      FROM point_transactions pt JOIN memberships m ON m.id = pt.membership_id WHERE m.customer_id = ? ORDER BY pt.id DESC LIMIT 50`, [customerId]);
    res.json({ customer, membership: membership || null, points: Number(points), history });
  } catch (error) { console.error("Customer loyalty detail:", error.message); res.status(500).json({ message: "Membership unavailable." }); }
});

router.post("/customers/:id/membership", async (req, res) => {
  const customerId = positiveId(req.params.id);
  const tierId = positiveId(req.body?.tierId);
  const reason = label(req.body?.reason, 200);
  if (!customerId || !tierId || !reason) return res.status(400).json({ message: "Choose a customer and tier, and record the reason for a manual change." });
  const connection = await db.getConnection(); let committed = false;
  try {
    await connection.beginTransaction();
    const [[customer]] = await connection.execute("SELECT account_id FROM customer_profiles WHERE account_id = ? FOR UPDATE", [customerId]);
    const [[tier]] = await connection.execute("SELECT id, name FROM membership_tiers WHERE id = ?", [tierId]);
    if (!customer || !tier) return res.status(404).json({ message: "Customer or tier not found." });
    const [[current]] = await connection.execute(`SELECT id, tier_id AS tierId, starts_on = CURRENT_DATE() AS startedToday FROM memberships WHERE customer_id = ?
      AND starts_on <= CURRENT_DATE() AND (ends_on IS NULL OR ends_on >= CURRENT_DATE()) ORDER BY id DESC LIMIT 1`, [customerId]);
    if (current?.tierId === tierId) return res.status(409).json({ message: "Customer already has this tier." });
    let membershipId;
    if (current?.startedToday) {
      await connection.execute("UPDATE memberships SET tier_id = ? WHERE id = ?", [tierId, current.id]);
      membershipId = current.id;
    } else {
      if (current) await connection.execute("UPDATE memberships SET ends_on = DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY) WHERE id = ?", [current.id]);
      const [result] = await connection.execute("INSERT INTO memberships (customer_id, tier_id, starts_on) VALUES (?, ?, CURRENT_DATE())", [customerId, tierId]);
      membershipId = result.insertId;
    }
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'membership.assigned', 'memberships', ?, ?)", [req.admin.id, String(membershipId), JSON.stringify({ customerId, tierId, previousId: current?.id || null, previousTierId: current?.tierId || null, reason })]);
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)", [
      customerId,
      "Cập nhật hạng thẻ thành viên / Membership Tier Updated",
      `Hạng thành viên của Quý khách đã được cập nhật lên ${tier.name} tại Franci.T Hills Golf & Resort. / Your membership tier has been updated to ${tier.name} at Franci.T Hills Golf & Resort.`,
    ]);
    await connection.commit(); committed = true;
    res.status(201).json({ id: membershipId });
  } catch (error) { console.error("Assign membership:", error.message); res.status(500).json({ message: "Could not assign membership." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

router.post("/customers/:id/points", async (req, res) => {
  const customerId = positiveId(req.params.id);
  const delta = Number(req.body?.pointsDelta);
  const reason = label(req.body?.reason, 200);
  if (!customerId || !Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > 1000000 || !reason) return res.status(400).json({ message: "Enter an integer point adjustment and reason." });
  const connection = await db.getConnection(); let committed = false;
  try {
    await connection.beginTransaction();
    const [[customer]] = await connection.execute("SELECT account_id FROM customer_profiles WHERE account_id = ? FOR UPDATE", [customerId]);
    if (!customer) return res.status(404).json({ message: "Customer not found." });
    const [[membership]] = await connection.execute(`SELECT id FROM memberships WHERE customer_id = ? AND starts_on <= CURRENT_DATE()
      AND (ends_on IS NULL OR ends_on >= CURRENT_DATE()) ORDER BY id DESC LIMIT 1`, [customerId]);
    if (!membership) return res.status(409).json({ message: "Assign a membership tier before recording points." });
    const [[{ balance }]] = await connection.execute(`SELECT COALESCE(SUM(pt.points_delta), 0) AS balance FROM memberships m
      LEFT JOIN point_transactions pt ON pt.membership_id = m.id WHERE m.customer_id = ?`, [customerId]);
    if (Number(balance) + delta < 0) return res.status(409).json({ message: "Points balance cannot become negative." });
    const [result] = await connection.execute("INSERT INTO point_transactions (membership_id, points_delta, reason) VALUES (?, ?, ?)", [membership.id, delta, reason]);
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'points.adjusted', 'point_transactions', ?, ?)", [req.admin.id, String(result.insertId), JSON.stringify({ customerId, delta, reason })]);
    const signedDelta = delta > 0 ? `+${delta}` : String(delta);
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)", [
      customerId,
      "Cập nhật điểm tích lũy / Loyalty Points Updated",
      `Tài khoản thành viên của Quý khách vừa được điều chỉnh ${signedDelta} điểm (${reason}). / Your loyalty balance was adjusted by ${signedDelta} points (${reason}).`,
    ]);
    await connection.commit(); committed = true;
    res.status(201).json({ id: result.insertId, points: Number(balance) + delta });
  } catch (error) { console.error("Adjust points:", error.message); res.status(500).json({ message: "Could not record points." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

router.get("/offers", async (_req, res) => {
  try { const [rows] = await db.query("SELECT id, code, title, description, category, DATE_FORMAT(starts_at, '%Y-%m-%dT%H:%i') AS startsAt, DATE_FORMAT(ends_at, '%Y-%m-%dT%H:%i') AS endsAt, status FROM offers ORDER BY id DESC LIMIT 200"); res.json(rows); }
  catch (error) { console.error("Offer list:", error.message); res.status(500).json({ message: "Offers unavailable." }); }
});

router.post("/offers", async (req, res) => {
  const offerCode = code(req.body?.code);
  const title = label(req.body?.title, 200);
  const description = label(req.body?.description, 10000);
  const category = ["Hotel", "Golf", "Wellness", "Dining"].includes(req.body?.category) ? req.body.category : null;
  const startsAt = dateTime(req.body?.startsAt);
  const endsAt = dateTime(req.body?.endsAt);
  if (!offerCode || !title || !description || !category || !startsAt || !endsAt || endsAt <= startsAt) return res.status(400).json({ message: "Enter complete offer terms and dates." });
  try {
    const [result] = await db.execute("INSERT INTO offers (code, title, description, category, starts_at, ends_at, status) VALUES (?, ?, ?, ?, ?, ?, 'draft')", [offerCode, title, description, category, startsAt, endsAt]);
    res.status(201).json({ id: result.insertId, status: "draft" });
  } catch (error) { res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({ message: error.code === "ER_DUP_ENTRY" ? "Offer code already exists." : "Could not create offer." }); }
});

router.patch("/offers/:id", async (req, res) => {
  const offerId = positiveId(req.params.id);
  const status = req.body?.status;
  if (!offerId || !["draft", "active", "archived"].includes(status)) return res.status(400).json({ message: "Choose a valid offer status." });
  const connection = await db.getConnection(); let committed = false;
  try {
    await connection.beginTransaction();
    const [[offer]] = await connection.execute("SELECT id, status, starts_at AS startsAt, ends_at AS endsAt FROM offers WHERE id = ? FOR UPDATE", [offerId]);
    if (!offer) return res.status(404).json({ message: "Offer not found." });
    if (status === "active" && (!offer.startsAt || !offer.endsAt || offer.endsAt <= new Date())) return res.status(409).json({ message: "Offer dates must include a future end time." });
    if (offer.status !== status) {
      await connection.execute("UPDATE offers SET status = ? WHERE id = ?", [status, offerId]);
      await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'offer.status_changed', 'offers', ?, ?)", [req.admin.id, String(offerId), JSON.stringify({ from: offer.status, to: status })]);
    }
    await connection.commit(); committed = true;
    res.json({ id: offerId, status });
  } catch (error) { console.error("Offer status:", error.message); res.status(500).json({ message: "Could not update offer." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

export default router;
