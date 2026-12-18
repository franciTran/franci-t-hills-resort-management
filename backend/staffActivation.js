import { Router } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import bcrypt from "bcrypt";
import db from "./config/db.js";

const router = Router();

router.post("/activate", async (req, res) => {
  const id = Number(req.body?.accountId);
  const token = req.body?.token;
  const password = req.body?.password;
  if (!Number.isSafeInteger(id) || id < 1 || typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)
    || typeof password !== "string" || password.length < 12 || password.length > 128) {
    return res.status(400).json({ message: "Check the invitation link and use a password of 12–128 characters." });
  }
  const hash = createHash("sha256").update(token).digest("hex");
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[invite]] = await connection.execute(
      `SELECT a.status, a.display_name AS staffName, a.email AS staffEmail,
        i.created_by AS invitedBy, i.token_hash AS tokenHash, i.expires_at > NOW() AS validTime,
        i.accepted_at AS acceptedAt FROM accounts a
       JOIN staff_invitations i ON i.account_id = a.id WHERE a.id = ? FOR UPDATE`, [id]
    );
    if (!invite || invite.status !== "disabled" || !invite.validTime || invite.acceptedAt
      || !timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(invite.tokenHash, "hex"))) {
      return res.status(409).json({ message: "This invitation is invalid, expired or already used." });
    }
    await connection.execute("UPDATE accounts SET password_hash = ?, status = 'active' WHERE id = ?", [await bcrypt.hash(password, 12), id]);
    await connection.execute("UPDATE staff_invitations SET accepted_at = NOW() WHERE account_id = ?", [id]);
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)",
      [invite.invitedBy, "Employee account activated", `${invite.staffName} (${invite.staffEmail}) has activated their staff account.`]);
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id) VALUES (?, 'staff.activated', 'accounts', ?)", [id, String(id)]);
    await connection.commit();
    committed = true;
    res.json({ activated: true });
  } catch (error) {
    console.error("Activate staff account error:", error.message);
    res.status(500).json({ message: "Could not activate staff account." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

export default router;
