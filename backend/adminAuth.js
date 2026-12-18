import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import db from "./config/db.js";

const router = Router();
const cookieName = "franci_admin";
const cookieOptions = `HttpOnly; SameSite=Lax; Path=/api${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;

function session(req) {
  const token = req.headers.cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (!token) return null;
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  return payload.type === "admin" ? payload : null;
}

async function staff(accountId) {
  const [[row]] = await db.execute(
    `SELECT a.id, a.display_name AS name, a.email, a.session_version AS sessionVersion, r.name AS role
     FROM accounts a JOIN staff_profiles s ON s.account_id = a.id
     JOIN account_roles ar ON ar.account_id = a.id JOIN roles r ON r.id = ar.role_id
     WHERE a.id = ? AND a.status = 'active' AND r.code = 'admin'`, [accountId]
  );
  return row || null;
}

async function requireAdminSession(req, res, next) {
  try {
    const payload = session(req);
    const admin = payload && await staff(payload.accountId);
    if (!admin || admin.sessionVersion !== (payload.sessionVersion ?? 0)) return res.status(401).json({ message: "Please sign in as an administrator." });
    if (!payload.sid) return res.status(401).json({ message: "Please sign in again to enable PIN protection." });
    const [[gate]] = await db.execute(
      `SELECT s.is_unlocked AS isUnlocked, p.account_id AS pinAccountId
       FROM admin_gate_sessions s LEFT JOIN admin_pin_security p ON p.account_id = s.account_id
       WHERE s.id = ? AND s.account_id = ? AND s.expires_at > NOW()`,
      [payload.sid, admin.id]
    );
    if (!gate) return res.status(401).json({ message: "Please sign in again." });
    req.admin = admin;
    req.adminGate = { sid: payload.sid, pinConfigured: gate.pinAccountId !== null, unlocked: Boolean(gate.isUnlocked) };
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") return res.status(401).json({ message: "Please sign in again." });
    next(error);
  }
}

export function requireAdmin(req, res, next) {
  requireAdminSession(req, res, () => {
    if (!req.adminGate.pinConfigured) return res.status(423).json({ message: "Set an administrator PIN before continuing.", code: "PIN_SETUP_REQUIRED" });
    if (!req.adminGate.unlocked) return res.status(423).json({ message: "Enter your administrator PIN to continue.", code: "PIN_REQUIRED" });
    next();
  });
}

router.post("/login", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = req.body?.password;
  if (typeof password !== "string") return res.status(400).json({ message: "Invalid credentials." });
  try {
    const [[row]] = await db.execute("SELECT id, password_hash FROM accounts WHERE email = ? AND status = 'active'", [email]);
    if (!row || !(await bcrypt.compare(password, row.password_hash))) return res.status(401).json({ message: "Email hoặc mật khẩu không chính xác." });
    const admin = await staff(row.id);
    if (!admin) return res.status(403).json({ message: "Tài khoản này không có quyền quản trị." });
    const sid = randomUUID();
    const token = jwt.sign({ accountId: row.id, type: "admin", sessionVersion: admin.sessionVersion, sid }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
    const expiresAt = new Date(jwt.decode(token).exp * 1000);
    await db.execute("INSERT INTO admin_gate_sessions (id, account_id, is_unlocked, expires_at) VALUES (?, ?, 1, ?)", [sid, row.id, expiresAt]);
    const [[pin]] = await db.execute("SELECT account_id FROM admin_pin_security WHERE account_id = ?", [row.id]);
    res.setHeader("Set-Cookie", `${cookieName}=${token}; ${cookieOptions}`);
    res.json({ admin, gate: { pinConfigured: Boolean(pin), unlocked: true } });
  } catch (error) {
    console.error("Admin login error:", error.message);
    res.status(500).json({ message: "Administrator sign in is temporarily unavailable." });
  }
});

router.get("/me", requireAdminSession, (req, res) => res.json({ admin: req.admin, gate: { pinConfigured: req.adminGate.pinConfigured, unlocked: req.adminGate.unlocked } }));

router.post("/pin/setup", requireAdminSession, async (req, res) => {
  const pin = req.body?.pin;
  if (req.adminGate.pinConfigured) return res.status(409).json({ message: "PIN already configured. Sign in again to reset it." });
  if (typeof pin !== "string" || !/^\d{6}$/.test(pin) || /^(\d)\1{5}$/.test(pin)) return res.status(400).json({ message: "Use a six-digit PIN without six identical digits.", code: "PIN_WEAK" });
  try {
    const hash = await bcrypt.hash(pin, 12);
    await db.execute("INSERT INTO admin_pin_security (account_id, pin_hash) VALUES (?, ?)", [req.admin.id, hash]);
    res.json({ gate: { pinConfigured: true, unlocked: true } });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "PIN already configured." });
    console.error("Admin PIN setup error:", error.message);
    res.status(500).json({ message: "Could not set administrator PIN." });
  }
});

router.post("/lock", requireAdminSession, async (req, res) => {
  try {
    await db.execute("UPDATE admin_gate_sessions SET is_unlocked = 0 WHERE id = ?", [req.adminGate.sid]);
    res.status(204).end();
  } catch (error) {
    console.error("Admin lock error:", error.message);
    res.status(500).json({ message: "Could not lock administrator access." });
  }
});

router.post("/pin/unlock", requireAdminSession, async (req, res) => {
  const pin = req.body?.pin;
  if (typeof pin !== "string" || !/^\d{6}$/.test(pin)) return res.status(400).json({ message: "Enter your six-digit PIN." });
  try {
    const [[security]] = await db.execute("SELECT pin_hash AS pinHash, failed_attempts AS failedAttempts, locked_until AS lockedUntil FROM admin_pin_security WHERE account_id = ?", [req.admin.id]);
    if (!security) return res.status(423).json({ message: "Set an administrator PIN first.", code: "PIN_SETUP_REQUIRED" });
    if (security.lockedUntil && new Date(security.lockedUntil).getTime() > Date.now()) return res.status(429).json({ message: "Too many attempts. Try again later or sign in with your password." });
    if (!(await bcrypt.compare(pin, security.pinHash))) {
      await db.execute(`UPDATE admin_pin_security SET failed_attempts = IF(locked_until <= NOW(), 1, failed_attempts + 1),
        locked_until = IF(IF(locked_until <= NOW(), 1, failed_attempts + 1) >= 5, DATE_ADD(NOW(), INTERVAL 15 MINUTE), NULL)
        WHERE account_id = ?`, [req.admin.id]);
      return res.status(401).json({ message: "Mã PIN không đúng.", code: "PIN_INCORRECT" });
    }
    await db.execute("UPDATE admin_pin_security SET failed_attempts = 0, locked_until = NULL WHERE account_id = ?", [req.admin.id]);
    await db.execute("UPDATE admin_gate_sessions SET is_unlocked = 1 WHERE id = ?", [req.adminGate.sid]);
    res.json({ gate: { pinConfigured: true, unlocked: true } });
  } catch (error) {
    console.error("Admin PIN unlock error:", error.message);
    res.status(500).json({ message: "Could not verify administrator PIN." });
  }
});

router.patch("/me", requireAdmin, async (req, res) => {
  const name = req.body?.name;
  if (typeof name !== "string" || !name.trim() || name.trim().length > 150) return res.status(400).json({ message: "Invalid name." });
  try {
    await db.execute("UPDATE accounts SET display_name = ? WHERE id = ?", [name.trim(), req.admin.id]);
    res.json({ admin: { ...req.admin, name: name.trim() } });
  } catch (error) {
    console.error("Admin profile error:", error.message);
    res.status(500).json({ message: "Could not save profile." });
  }
});

router.post("/logout", async (req, res) => {
  try {
    const payload = session(req);
    if (payload?.sid) await db.execute("DELETE FROM admin_gate_sessions WHERE id = ?", [payload.sid]);
  } catch { /* Expired cookies are cleared below. */ }
  res.setHeader("Set-Cookie", `${cookieName}=; ${cookieOptions}; Max-Age=0`);
  res.status(204).end();
});

export default router;
