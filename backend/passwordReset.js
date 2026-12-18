import { Router } from "express";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import nodemailer from "nodemailer";
import db from "./config/db.js";

const router = Router();
const sentTestEmails = [];
export { sentTestEmails };

const hashToken = (token) => createHash("sha256").update(token).digest("hex");
const configured = () => process.env.NODE_ENV === "test" || Boolean(
  process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER
  && process.env.SMTP_PASSWORD && process.env.SMTP_FROM && process.env.PUBLIC_APP_ORIGIN
);

async function sendResetEmail(to, kind, token) {
  const origin = process.env.PUBLIC_APP_ORIGIN || "http://localhost:5173";
  const path = kind === "admin" ? "/admin/reset-password" : "/reset-password";
  const link = `${origin.replace(/\/$/, "")}${path}#${token}`;
  const transport = process.env.NODE_ENV === "test"
    ? nodemailer.createTransport({ streamTransport: true, buffer: true })
    : nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      requireTLS: process.env.SMTP_SECURE !== "true",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    });
  const text = `A password reset was requested for your FRANCI.T HILLS account.\n\nOpen this link within 30 minutes:\n${link}\n\nIf you did not request this, you can ignore this email.`;
  await transport.sendMail({ from: process.env.SMTP_FROM || "FRANCI.T HILLS <test@example.com>", to,
    subject: "FRANCI.T HILLS password reset", text });
  if (process.env.NODE_ENV === "test") sentTestEmails.push({ to, kind, text });
}

router.post("/request", async (req, res) => {
  const kind = req.body?.kind;
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!["admin", "customer"].includes(kind) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (!configured()) return res.status(503).json({ message: "Email delivery is not configured yet. Contact the system operator." });
  try {
    const query = kind === "admin"
      ? `SELECT a.id FROM accounts a JOIN staff_profiles s ON s.account_id = a.id
         JOIN account_roles ar ON ar.account_id = a.id JOIN roles r ON r.id = ar.role_id AND r.code = 'admin'
         WHERE a.email = ? AND a.status = 'active'`
      : `SELECT a.id FROM accounts a JOIN customer_profiles c ON c.account_id = a.id
         WHERE a.email = ? AND a.status = 'active'`;
    const [[account]] = await db.execute(query, [email]);
    if (account) {
      const [[recent]] = await db.execute(
        `SELECT id FROM account_password_resets WHERE account_id = ? AND kind = ?
         AND created_at > DATE_SUB(NOW(), INTERVAL 5 MINUTE) ORDER BY id DESC LIMIT 1`,
        [account.id, kind]
      );
      if (!recent) {
        const token = randomBytes(32).toString("base64url");
        const [result] = await db.execute(
          `INSERT INTO account_password_resets (account_id, kind, token_hash, expires_at)
           VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))`,
          [account.id, kind, hashToken(token)]
        );
        try { await sendResetEmail(email, kind, token); }
        catch (error) {
          try { await db.execute("DELETE FROM account_password_resets WHERE id = ?", [result.insertId]); }
          catch (cleanupError) { console.error("Password reset cleanup error:", cleanupError.message); }
          console.error("Password reset email error:", error.message);
          return res.status(202).json({ message: "If this account exists, a reset link will be sent to its email address." });
        }
      }
    }
    res.status(202).json({ message: "If this account exists, a reset link will be sent to its email address." });
  } catch (error) {
    console.error("Password reset request error:", error.message);
    res.status(500).json({ message: "Could not process password reset request." });
  }
});

router.post("/confirm", async (req, res) => {
  const kind = req.body?.kind;
  const token = req.body?.token;
  const password = req.body?.password;
  if (!["admin", "customer"].includes(kind) || typeof token !== "string"
    || !/^[A-Za-z0-9_-]{43}$/.test(token) || typeof password !== "string"
    || password.length < 12 || password.length > 128) {
    return res.status(400).json({ message: "Use a valid link and a password of 12–128 characters." });
  }
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[reset]] = await connection.execute(
      `SELECT p.id, p.account_id AS accountId, p.expires_at > NOW() AS validTime,
        p.used_at AS usedAt, a.status FROM account_password_resets p
       JOIN accounts a ON a.id = p.account_id
       WHERE p.token_hash = ? AND p.kind = ? FOR UPDATE`,
      [hashToken(token), kind]
    );
    if (!reset || !reset.validTime || reset.usedAt || reset.status !== "active") {
      return res.status(409).json({ message: "This reset link is invalid, expired or already used." });
    }
    await connection.execute("UPDATE accounts SET password_hash = ?, session_version = session_version + 1 WHERE id = ?", [await bcrypt.hash(password, 12), reset.accountId]);
    await connection.execute("UPDATE account_password_resets SET used_at = NOW() WHERE account_id = ? AND kind = ? AND used_at IS NULL", [reset.accountId, kind]);
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id) VALUES (?, 'account.password_reset', 'accounts', ?)",
      [reset.accountId, String(reset.accountId)]
    );
    await connection.commit();
    committed = true;
    res.json({ reset: true });
  } catch (error) {
    console.error("Password reset confirm error:", error.message);
    res.status(500).json({ message: "Could not reset password." });
  } finally {
    try { if (!committed) await connection.rollback(); } finally { connection.release(); }
  }
});

export default router;
