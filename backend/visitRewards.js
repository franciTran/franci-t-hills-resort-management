const serviceDates = {
  golf: ["golf_bookings", "preferred_date"],
  wellness: ["wellness_bookings", "DATE(preferred_at)"],
  dining: ["dining_bookings", "DATE(preferred_at)"],
  leisure: ["leisure_bookings", "DATE(preferred_at)"],
  academy: ["academy_requests", "DATE(preferred_at)"],
};

export async function readVisitRewardPolicy(connection) {
  const [[row]] = await connection.execute("SELECT setting_value AS value FROM system_settings WHERE setting_key = 'visit_reward_policy'");
  if (!row) return null;
  const policy = typeof row.value === "string" ? JSON.parse(row.value) : row.value;
  if (policy?.currency !== "USD" || policy?.qualifyingSpend !== "500.00" || policy?.discountPercent !== 5) return null;
  return policy;
}

async function createStayVisit(connection, customerId, stayId, startsOn, endsOn) {
  const [[existing]] = await connection.execute("SELECT id, discount_source_visit_id AS sourceId FROM resort_visits WHERE stay_booking_id = ? FOR UPDATE", [stayId]);
  if (existing) return existing;
  const [created] = await connection.execute(`INSERT INTO resort_visits (customer_id, starts_on, ends_on, stay_booking_id)
    VALUES (?, ?, ?, ?)`, [customerId, startsOn, endsOn, stayId]);
  const stay = { id: created.insertId, sourceId: null };
  const [days] = await connection.execute(`SELECT id, discount_source_visit_id AS sourceId FROM resort_visits
    WHERE customer_id = ? AND day_on >= ? AND day_on < ? FOR UPDATE`, [customerId, startsOn, endsOn]);
  for (const day of days) {
    if (day.sourceId) {
      if (stay.sourceId && stay.sourceId !== day.sourceId) throw new Error("Overlapping visit discount claims need review.");
      await connection.execute("UPDATE resort_visits SET discount_source_visit_id = NULL WHERE id = ?", [day.id]);
      await connection.execute("UPDATE resort_visits SET discount_source_visit_id = ? WHERE id = ?", [day.sourceId, stay.id]);
      stay.sourceId = day.sourceId;
    }
    await connection.execute("UPDATE invoices SET visit_id = ? WHERE visit_id = ?", [stay.id, day.id]);
    await connection.execute("UPDATE resort_visits SET discount_source_visit_id = ? WHERE discount_source_visit_id = ?", [stay.id, day.id]);
    await connection.execute("DELETE FROM resort_visits WHERE id = ?", [day.id]);
  }
  return stay;
}

export async function resolveVisit(connection, { customerId, type, bookingId }) {
  if (type === "stay") {
    const [[booking]] = await connection.execute(`SELECT DATE_FORMAT(arrival_date, '%Y-%m-%d') AS startsOn,
      DATE_FORMAT(departure_date, '%Y-%m-%d') AS endsOn FROM stay_bookings WHERE id = ? AND customer_id = ?`,
    [bookingId, customerId]);
    return createStayVisit(connection, customerId, bookingId, booking.startsOn, booking.endsOn);
  }
  const [table, dateColumn] = serviceDates[type];
  const [[booking]] = await connection.execute(`SELECT DATE_FORMAT(${dateColumn}, '%Y-%m-%d') AS visitDate
    FROM ${table} WHERE id = ? AND customer_id = ?`, [bookingId, customerId]);
  const [[stay]] = await connection.execute(`SELECT id, DATE_FORMAT(arrival_date, '%Y-%m-%d') AS startsOn,
    DATE_FORMAT(departure_date, '%Y-%m-%d') AS endsOn FROM stay_bookings
    WHERE customer_id = ? AND status IN ('confirmed', 'completed')
      AND arrival_date <= ? AND departure_date > ? ORDER BY arrival_date DESC, id DESC LIMIT 1`,
  [customerId, booking.visitDate, booking.visitDate]);
  if (stay) return createStayVisit(connection, customerId, stay.id, stay.startsOn, stay.endsOn);
  await connection.execute(`INSERT INTO resort_visits (customer_id, starts_on, ends_on, day_on)
    VALUES (?, ?, DATE_ADD(?, INTERVAL 1 DAY), ?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
  [customerId, booking.visitDate, booking.visitDate, booking.visitDate]);
  const [[visit]] = await connection.execute("SELECT id, discount_source_visit_id AS sourceId FROM resort_visits WHERE customer_id = ? AND day_on = ? FOR UPDATE", [customerId, booking.visitDate]);
  return visit;
}

export async function claimNextVisitDiscount(connection, customerId, visit, policy) {
  if (visit.sourceId) return true;
  const [[{ invoices }]] = await connection.execute("SELECT COUNT(*) AS invoices FROM invoices WHERE visit_id = ?", [visit.id]);
  if (invoices) return false;
  const [[source]] = await connection.execute(`SELECT source.id FROM resort_visits source
    JOIN resort_visits target ON target.id = ? AND target.customer_id = source.customer_id
    WHERE source.customer_id = ? AND source.ends_on <= target.starts_on
      AND NOT EXISTS (SELECT 1 FROM resort_visits between_visit
        WHERE between_visit.customer_id = source.customer_id
          AND between_visit.starts_on >= source.ends_on
          AND between_visit.starts_on < target.starts_on)
      AND NOT EXISTS (SELECT 1 FROM resort_visits claimed WHERE claimed.discount_source_visit_id = source.id)
      AND (SELECT COALESCE(SUM(p.amount), 0) FROM invoices i
        JOIN payments p ON p.invoice_id = i.id AND p.status = 'succeeded'
        WHERE i.visit_id = source.id AND i.status = 'issued' AND p.currency = ?) >= ?
    ORDER BY source.ends_on DESC, source.id DESC LIMIT 1`, [visit.id, customerId, policy.currency, policy.qualifyingSpend]);
  if (!source) return false;
  await connection.execute("UPDATE resort_visits SET discount_source_visit_id = ? WHERE id = ?", [source.id, visit.id]);
  return true;
}

export function discountedCharge(grossAmount, discounted, policy) {
  const [whole, fraction = ""] = String(grossAmount).split(".");
  const grossCents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  const percent = discounted ? policy.discountPercent : 0;
  const discountCents = Math.round(grossCents * percent / 100);
  const money = (cents) => (cents / 100).toFixed(2);
  return { gross: money(grossCents), percent, discount: money(discountCents), net: money(grossCents - discountCents) };
}
