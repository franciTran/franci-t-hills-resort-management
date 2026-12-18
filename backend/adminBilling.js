import { Router } from "express";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";
import { applyPaidSpending } from "./loyaltyEngine.js";
import { claimNextVisitDiscount, discountedCharge, readVisitRewardPolicy, resolveVisit } from "./visitRewards.js";

const router = Router();
router.use(requireAdmin);
const bookingTables = {
  stay: ["stay_bookings", "stay_booking_id"], golf: ["golf_bookings", "golf_booking_id"],
  wellness: ["wellness_bookings", "wellness_booking_id"], dining: ["dining_bookings", "dining_booking_id"],
  leisure: ["leisure_bookings", "leisure_booking_id"], academy: ["academy_requests", "academy_request_id"],
};
const id = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;
const amount = (value) => /^(?:[1-9]\d{0,12})(?:\.\d{1,2})?$/.test(String(value)) ? String(value) : null;
const ratePercent = (value, fallback) => {
  if (value == null || value === "") return fallback;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 && num <= 25 ? Math.round(num * 100) / 100 : null;
};
const roundMoney = (cents) => (cents / 100).toFixed(2);

async function quoteBookingCharge(executor, type, bookingId) {
  if (type === "stay") {
    const [rows] = await executor.execute(
      `SELECT GREATEST(DATEDIFF(b.departure_date, b.arrival_date), 1) AS nights,
        r.amount AS rateAmount, r.currency AS rateCurrency
       FROM stay_bookings b
       JOIN stay_booking_rooms sbr ON sbr.booking_id = b.id
       JOIN room_types rt ON rt.id = sbr.room_type_id
       LEFT JOIN room_rates r ON r.id = (
         SELECT x.id FROM room_rates x WHERE x.room_type_id = rt.id
           AND b.arrival_date BETWEEN x.starts_on AND x.ends_on
         ORDER BY x.starts_on DESC, x.id DESC LIMIT 1
       )
       WHERE b.id = ?`,
      [bookingId]
    );
    const priced = rows.filter((row) => row.rateAmount != null);
    if (!priced.length) return { amount: null, currency: null, breakdown: "" };
    const currency = priced[0].rateCurrency;
    const cents = priced.reduce((sum, row) => sum + Math.round(Number(row.nights) * Number(row.rateAmount) * 100), 0);
    const total = roundMoney(cents);
    return { amount: total, currency, breakdown: `${priced.length} room(s) × ${priced[0].nights} night(s)` };
  }
  if (type === "golf") {
    const [[row]] = await executor.execute(
      `SELECT b.player_count AS players, r.amount AS rateAmount, r.currency AS rateCurrency
       FROM golf_bookings b
       LEFT JOIN golf_rates r ON r.id = (
         SELECT x.id FROM golf_rates x WHERE x.course_id = b.course_id
           AND b.preferred_date BETWEEN x.starts_on AND x.ends_on
         ORDER BY x.starts_on DESC, x.id DESC LIMIT 1
       )
       WHERE b.id = ?`,
      [bookingId]
    );
    if (!row || row.rateAmount == null) return { amount: null, currency: null, breakdown: "" };
    const [addons] = await executor.execute(
      `SELECT ga.name, ga.price_amount AS priceAmount, ga.price_currency AS priceCurrency, ga.pricing_unit AS pricingUnit
       FROM golf_booking_addons gba JOIN golf_addons ga ON ga.id = gba.addon_id
       WHERE gba.booking_id = ?`,
      [bookingId]
    );
    let cents = Math.round(Number(row.players) * Number(row.rateAmount) * 100);
    const parts = [`${row.players} player(s) × ${row.rateAmount} ${row.rateCurrency}`];
    for (const addon of addons) {
      if (addon.priceAmount == null || addon.priceCurrency !== row.rateCurrency) continue;
      const qty = addon.pricingUnit === "per_player" ? Number(row.players) : 1;
      cents += Math.round(qty * Number(addon.priceAmount) * 100);
      parts.push(`${addon.name} (${qty} × ${addon.priceAmount})`);
    }
    const [supplies] = await executor.execute(
      `SELECT i.name, bii.quantity FROM booking_inventory_items bii
       JOIN inventory_items i ON i.id = bii.item_id
       WHERE bii.golf_booking_id = ? ORDER BY i.name`, [bookingId]
    );
    return { amount: roundMoney(cents), currency: row.rateCurrency, breakdown: parts.join(" + "),
      supplies: supplies.map((item) => `${item.name} ×${item.quantity}`) };
  }
  if (type === "wellness") {
    const [[row]] = await executor.execute(
      `SELECT r.amount AS rateAmount, r.currency AS rateCurrency
       FROM wellness_bookings b
       LEFT JOIN wellness_rates r ON r.id = (
         SELECT x.id FROM wellness_rates x WHERE x.service_id = b.service_id
           AND DATE(b.preferred_at) BETWEEN x.starts_on AND x.ends_on
         ORDER BY x.starts_on DESC, x.id DESC LIMIT 1
       )
       WHERE b.id = ?`,
      [bookingId]
    );
    if (!row || row.rateAmount == null) return { amount: null, currency: null, breakdown: "" };
    return { amount: Number(row.rateAmount).toFixed(2), currency: row.rateCurrency, breakdown: `1 session × ${row.rateAmount} ${row.rateCurrency}` };
  }
  if (type === "dining") {
    const [[row]] = await executor.execute(
      `SELECT b.party_size AS partySize, da.price_amount AS priceAmount, da.price_currency AS priceCurrency, da.pricing_unit AS pricingUnit
       FROM dining_bookings b JOIN dining_areas da ON da.id = b.area_id WHERE b.id = ?`,
      [bookingId]
    );
    if (!row || row.priceAmount == null) return { amount: null, currency: null, breakdown: "" };
    const qty = row.pricingUnit === "per_table" ? 1 : Number(row.partySize || 1);
    const total = (qty * Number(row.priceAmount)).toFixed(2);
    return { amount: total, currency: row.priceCurrency, breakdown: `${qty} ${row.pricingUnit === "per_table" ? "table" : "guest(s)"} × ${row.priceAmount} ${row.priceCurrency}` };
  }
  if (type === "leisure") {
    const [[row]] = await executor.execute(
      `SELECT le.price_amount AS priceAmount, le.price_currency AS priceCurrency,
         le.pricing_unit AS pricingUnit, b.passenger_count AS passengers
       FROM leisure_bookings b JOIN leisure_experiences le ON le.id = b.experience_id WHERE b.id = ?`,
      [bookingId]
    );
    if (!row || row.priceAmount == null) return { amount: null, currency: null, breakdown: "" };
    const qty = row.pricingUnit === "per_person" ? Number(row.passengers || 1) : 1;
    return { amount: (qty * Number(row.priceAmount)).toFixed(2), currency: row.priceCurrency, breakdown: `Experience: ${qty} × ${row.priceAmount} ${row.priceCurrency}` };
  }
  if (type === "academy") {
    const [[row]] = await executor.execute(
      `SELECT b.participant_count AS participants, ap.price_amount AS priceAmount, ap.price_currency AS priceCurrency
       FROM academy_requests b JOIN academy_programs ap ON ap.id = b.program_id WHERE b.id = ?`,
      [bookingId]
    );
    if (!row || row.priceAmount == null) return { amount: null, currency: null, breakdown: "" };
    const qty = Number(row.participants || 1);
    const total = (qty * Number(row.priceAmount)).toFixed(2);
    return { amount: total, currency: row.priceCurrency, breakdown: `${qty} learner(s) × ${row.priceAmount} ${row.priceCurrency}` };
  }
  return { amount: null, currency: null, breakdown: "" };
}

router.get("/quote", async (req, res) => {
  const type = req.query.type;
  const bookingId = id(req.query.bookingId);
  if (!bookingTables[type] || !bookingId) return res.status(400).json({ message: "Invalid booking reference." });
  try {
    res.json(await quoteBookingCharge(db, type, bookingId));
  } catch (error) {
    console.error("Quote booking:", error.message);
    res.status(500).json({ message: "Could not calculate quote." });
  }
});

router.post("/invoices", async (req, res) => {
  const booking = bookingTables[req.body?.type];
  const bookingId = id(req.body?.bookingId);
  const total = amount(req.body?.amount);
  const currency = req.body?.currency;
  const svcPercent = ratePercent(req.body?.serviceChargePercent, 5);
  const vatPercent = ratePercent(req.body?.taxPercent, 8);
  if (!booking || !bookingId || !total || typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency) || svcPercent === null || vatPercent === null) {
    return res.status(400).json({ message: "Choose a billable booking and enter a valid charge, service fee and VAT rate." });
  }
  const [table, column] = booking;
  const connection = await db.getConnection(); let committed = false;
  try {
    await connection.beginTransaction();
    const [[reservation]] = await connection.execute(`SELECT customer_id AS customerId, status FROM ${table} WHERE id = ? FOR UPDATE`, [bookingId]);
    if (!reservation) return res.status(404).json({ message: "Booking not found." });
    await connection.execute("SELECT account_id FROM customer_profiles WHERE account_id = ? FOR UPDATE", [reservation.customerId]);
    if (reservation.status !== "confirmed" && !(["stay", "golf", "academy"].includes(req.body.type) && reservation.status === "completed")) {
      return res.status(409).json({ message: "Only confirmed bookings or completed stays, Golf rounds and lessons can be invoiced." });
    }
    const [[existing]] = await connection.execute(`SELECT id FROM invoices WHERE ${column} = ?`, [bookingId]);
    if (existing) return res.status(409).json({ message: "This booking already has an invoice." });
    const policy = await readVisitRewardPolicy(connection);
    if (!policy) return res.status(503).json({ message: "Visit reward policy is not configured; invoice was not issued." });
    const visit = await resolveVisit(connection, { customerId: reservation.customerId, type: req.body.type, bookingId });
    const discountEarned = await claimNextVisitDiscount(connection, reservation.customerId, visit, policy);
    const charge = discountedCharge(total, discountEarned, policy);
    const netCents = Math.round(Number(charge.net) * 100);
    const svcCents = Math.round((netCents * svcPercent) / 100);
    const vatCents = Math.round(((netCents + svcCents) * vatPercent) / 100);
    const finalTotal = roundMoney(netCents + svcCents + vatCents);
    const serviceChargeAmount = roundMoney(svcCents);
    const taxAmount = roundMoney(vatCents);
    const [result] = await connection.execute(`INSERT INTO invoices
      (customer_id, visit_id, ${column}, currency, gross_amount, discount_percent, discount_amount, service_charge_percent, service_charge_amount, tax_percent, tax_amount, total_amount)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [reservation.customerId, visit.id, bookingId, currency, charge.gross, charge.percent, charge.discount, svcPercent, serviceChargeAmount, vatPercent, taxAmount, finalTotal]);
    await connection.execute("INSERT INTO invoice_lines (invoice_id, description, quantity, unit_amount, amount) VALUES (?, ?, 1, ?, ?)", [result.insertId, `${req.body.type} booking #${bookingId}`, total, total]);
    if (Number(charge.discount) > 0) {
      await connection.execute("INSERT INTO invoice_lines (invoice_id, description, quantity, unit_amount, amount) VALUES (?, ?, 1, ?, ?)", [result.insertId, `Visit reward discount (${charge.percent}%)`, `-${charge.discount}`, `-${charge.discount}`]);
    }
    if (svcCents > 0) {
      await connection.execute("INSERT INTO invoice_lines (invoice_id, description, quantity, unit_amount, amount) VALUES (?, ?, 1, ?, ?)", [result.insertId, `Service charge (${svcPercent}%)`, serviceChargeAmount, serviceChargeAmount]);
    }
    if (vatCents > 0) {
      await connection.execute("INSERT INTO invoice_lines (invoice_id, description, quantity, unit_amount, amount) VALUES (?, ?, 1, ?, ?)", [result.insertId, `VAT (${vatPercent}%)`, taxAmount, taxAmount]);
    }
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'invoice.issued', 'invoices', ?, ?)", [req.admin.id, String(result.insertId), JSON.stringify({ type: req.body.type, bookingId, visitId: visit.id, grossAmount: charge.gross, discountPercent: charge.percent, discountAmount: charge.discount, serviceChargePercent: svcPercent, serviceChargeAmount, taxPercent: vatPercent, taxAmount, totalAmount: finalTotal, currency })]);
    await connection.commit(); committed = true;
    res.status(201).json({ id: result.insertId, visitId: visit.id, grossAmount: charge.gross, discountPercent: charge.percent, discountAmount: charge.discount, serviceChargePercent: svcPercent, serviceChargeAmount, taxPercent: vatPercent, taxAmount, totalAmount: finalTotal, currency });
  } catch (error) { console.error("Issue invoice:", error.message); res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({ message: error.code === "ER_DUP_ENTRY" ? "This booking already has an invoice." : "Could not issue invoice." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

router.post("/payments", async (req, res) => {
  const invoiceId = id(req.body?.invoiceId);
  const paid = amount(req.body?.amount);
  const reference = typeof req.body?.reference === "string" ? req.body.reference.trim() : "";
  if (!invoiceId || !paid || !reference || reference.length > 150) return res.status(400).json({ message: "Enter an invoice, paid amount and verified receipt reference." });
  const connection = await db.getConnection(); let committed = false;
  try {
    await connection.beginTransaction();
    const [[owner]] = await connection.execute("SELECT customer_id AS customerId FROM invoices WHERE id = ?", [invoiceId]);
    if (!owner) return res.status(404).json({ message: "Invoice not found." });
    await connection.execute("SELECT account_id FROM customer_profiles WHERE account_id = ? FOR UPDATE", [owner.customerId]);
    const [[invoice]] = await connection.execute("SELECT id, customer_id AS customerId, visit_id AS visitId, total_amount AS total, currency, status FROM invoices WHERE id = ? FOR UPDATE", [invoiceId]);
    if (invoice.status !== "issued") return res.status(409).json({ message: "Voided invoices cannot receive payment." });
    const [[{ paidTotal }]] = await connection.execute("SELECT COALESCE(SUM(amount), 0) AS paidTotal FROM payments WHERE invoice_id = ? AND status = 'succeeded'", [invoiceId]);
    if (Math.round(Number(paidTotal) * 100) + Math.round(Number(paid) * 100) > Math.round(Number(invoice.total) * 100)) return res.status(409).json({ message: "Payment exceeds the unpaid invoice balance." });
    const policy = await readVisitRewardPolicy(connection);
    const [[{ priorVisitSpend }]] = await connection.execute(`SELECT COALESCE(SUM(p.amount), 0) AS priorVisitSpend
      FROM invoices i JOIN payments p ON p.invoice_id = i.id AND p.status = 'succeeded'
      WHERE i.visit_id = ? AND i.status = 'issued' AND p.currency = 'USD'`, [invoice.visitId]);
    const [result] = await connection.execute(`INSERT INTO payments (invoice_id, amount, currency, status, provider_reference, paid_at)
      VALUES (?, ?, ?, 'succeeded', ?, NOW())`, [invoiceId, paid, invoice.currency, reference]);
    const visitSpend = Number(priorVisitSpend) + (invoice.visitId && invoice.currency === policy?.currency ? Number(paid) : 0);
    const qualifiedNext = Boolean(invoice.visitId && policy && visitSpend >= Number(policy.qualifyingSpend));
    if (invoice.visitId && policy && Number(priorVisitSpend) < Number(policy.qualifyingSpend) && qualifiedNext) {
      await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)",
        [invoice.customerId, "Ưu đãi lần đến tiếp theo / Next visit reward", `Bạn đã thanh toán từ ${policy.qualifyingSpend} ${policy.currency} cho các dịch vụ trong lần đến này. Lần đến tiếp theo được giảm ${policy.discountPercent}% trên giá dịch vụ. / Your paid services in this visit reached ${policy.qualifyingSpend} ${policy.currency}; your next visit earns ${policy.discountPercent}% off service charges.`]);
    }
    const loyalty = await applyPaidSpending(connection, { customerId: invoice.customerId, invoiceId, paymentAmount: paid, currency: invoice.currency, actorId: req.admin.id });
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'payment.recorded', 'payments', ?, ?)", [req.admin.id, String(result.insertId), JSON.stringify({ invoiceId, amount: paid, currency: invoice.currency, reference, loyalty })]);
    await connection.commit(); committed = true;
    res.status(201).json({ id: result.insertId, loyalty, visitReward: { paidUsd: visitSpend, qualifiedNext } });
  } catch (error) { console.error("Record payment:", error.message); res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({ message: error.code === "ER_DUP_ENTRY" ? "This receipt reference has already been used." : "Could not record payment." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

router.get("/invoices-ledger", async (_req, res) => {
  try {
    const [items] = await db.execute(`SELECT i.id, a.display_name AS customer, a.email AS customerEmail,
      i.currency, i.gross_amount AS grossAmount,
      i.discount_percent AS discountPercent, i.discount_amount AS discountAmount,
      i.service_charge_percent AS serviceChargePercent, i.service_charge_amount AS serviceChargeAmount,
      i.tax_percent AS taxPercent, i.tax_amount AS taxAmount,
      i.total_amount AS amount, i.status, i.issued_at AS issuedAt,
      (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.invoice_id = i.id AND p.status = 'succeeded') AS paidAmount,
      (SELECT GROUP_CONCAT(p.provider_reference ORDER BY p.id SEPARATOR '; ') FROM payments p WHERE p.invoice_id = i.id AND p.status = 'succeeded') AS receiptRefs,
      CASE WHEN i.stay_booking_id IS NOT NULL THEN 'stay' WHEN i.golf_booking_id IS NOT NULL THEN 'golf'
        WHEN i.wellness_booking_id IS NOT NULL THEN 'wellness' WHEN i.dining_booking_id IS NOT NULL THEN 'dining'
        WHEN i.leisure_booking_id IS NOT NULL THEN 'leisure' WHEN i.academy_request_id IS NOT NULL THEN 'academy'
        ELSE 'membership' END AS bookingType,
      COALESCE(i.stay_booking_id, i.golf_booking_id, i.wellness_booking_id, i.dining_booking_id,
        i.leisure_booking_id, i.academy_request_id, i.membership_id) AS bookingId
      FROM invoices i JOIN accounts a ON a.id = i.customer_id ORDER BY i.id DESC`);
    res.json({ items });
  } catch (error) {
    console.error("Export invoices ledger:", error.message);
    res.status(500).json({ message: "Could not load historical invoices." });
  }
});

export default router;
