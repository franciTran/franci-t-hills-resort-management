export async function readLoyaltyProgram(connection) {
  const [[row]] = await connection.execute("SELECT setting_value AS value FROM system_settings WHERE setting_key = 'loyalty_program'");
  if (!row) return null;
  return typeof row.value === "string" ? JSON.parse(row.value) : row.value;
}

export async function applyPaidSpending(connection, { customerId, invoiceId, paymentAmount, currency, actorId }) {
  const program = await readLoyaltyProgram(connection);
  if (!program || program.currency !== currency) return { applied: false, reason: "Loyalty program not configured for this currency." };
  const [[{ total }]] = await connection.execute(`SELECT COALESCE(SUM(p.amount), 0) AS total FROM payments p
    JOIN invoices i ON i.id = p.invoice_id WHERE i.customer_id = ? AND i.status = 'issued'
    AND p.status = 'succeeded' AND p.currency = ?`, [customerId, currency]);
  const after = Math.round(Number(total) * 100);
  const payment = Math.round(Number(paymentAmount) * 100);
  const before = after - payment;
  const divisor = Math.round(Number(program.amountPerPoint) * 100);
  const pointsEarned = divisor > 0 ? Math.floor(after / divisor) - Math.floor(before / divisor) : 0;
  const eligible = [...program.tiers].sort((a, b) => Number(a.minSpend) - Number(b.minSpend));
  const target = eligible.filter((tier) => after >= Math.round(Number(tier.minSpend) * 100)).at(-1);
  if (!target) return { applied: false, reason: "No eligible membership tier." };
  const [[current]] = await connection.execute(`SELECT m.id, m.tier_id AS tierId, m.starts_on = CURRENT_DATE() AS startedToday
    FROM memberships m WHERE m.customer_id = ? AND m.starts_on <= CURRENT_DATE()
    AND (m.ends_on IS NULL OR m.ends_on >= CURRENT_DATE()) ORDER BY m.id DESC LIMIT 1`, [customerId]);
  let membershipId = current?.id;
  const currentIndex = eligible.findIndex((tier) => tier.tierId === current?.tierId);
  const targetIndex = eligible.findIndex((tier) => tier.tierId === target.tierId);
  let promoted = false;
  if (!current || currentIndex < targetIndex) {
    if (current?.startedToday) {
      await connection.execute("UPDATE memberships SET tier_id = ? WHERE id = ?", [target.tierId, current.id]);
    } else {
      if (current) await connection.execute("UPDATE memberships SET ends_on = DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY) WHERE id = ?", [current.id]);
      const [result] = await connection.execute("INSERT INTO memberships (customer_id, tier_id, starts_on) VALUES (?, ?, CURRENT_DATE())", [customerId, target.tierId]);
      membershipId = result.insertId;
    }
    promoted = true;
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'membership.auto_promoted', 'memberships', ?, ?)",
      [actorId, String(membershipId), JSON.stringify({ customerId, tierId: target.tierId, spend: total, currency })]);
    const [[tierRow]] = await connection.execute("SELECT name FROM membership_tiers WHERE id = ?", [target.tierId]);
    const tierName = tierRow?.name || "Member";
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)", [
      customerId,
      "Chúc mừng nâng hạng thành viên / Membership Tier Upgraded",
      `Trân trọng chúc mừng Quý khách đã đạt hạng thẻ ${tierName} tại Franci.T Hills Golf & Resort. / Congratulations on reaching the ${tierName} membership tier at Franci.T Hills Golf & Resort.`,
    ]);
  }
  if (pointsEarned > 0) {
    const [result] = await connection.execute("INSERT INTO point_transactions (membership_id, points_delta, reason, invoice_id) VALUES (?, ?, ?, ?)",
      [membershipId, pointsEarned, `Paid invoice #${invoiceId}`, invoiceId]);
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id) VALUES (?, 'points.earned', 'point_transactions', ?)", [actorId, String(result.insertId)]);
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)", [
      customerId,
      "Cộng điểm tích lũy / Loyalty Points Earned",
      `Quý khách vừa nhận được +${pointsEarned} điểm thưởng từ hóa đơn #${invoiceId}. / You earned +${pointsEarned} loyalty points from invoice #${invoiceId}.`,
    ]);
  }
  return { applied: true, pointsEarned, promoted, tierId: promoted ? target.tierId : current.tierId, spend: total };
}
