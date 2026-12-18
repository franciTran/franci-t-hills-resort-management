import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import db from "./config/db.js";

const router = Router();
const cookieName = "franci_customer";
const cookieOptions = `HttpOnly; SameSite=Lax; Path=/api${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;

function setSession(res, accountId, sessionVersion = 0) {
  const token = jwt.sign({ accountId, type: "customer", sessionVersion }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
  res.setHeader("Set-Cookie", `${cookieName}=${token}; ${cookieOptions}`);
}

export async function requireCustomer(req, res, next) {
  const token = req.headers.cookie?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.type !== "customer") throw new Error("Wrong session type");
    const [[account]] = await db.execute("SELECT c.account_id, a.session_version AS sessionVersion FROM accounts a JOIN customer_profiles c ON c.account_id = a.id WHERE a.id = ? AND a.status = 'active'", [payload.accountId]);
    if (!account || account.sessionVersion !== (payload.sessionVersion ?? 0)) throw new Error("Account unavailable");
    req.customerId = payload.accountId;
    next();
  } catch {
    res.status(401).json({ message: "Please sign in again." });
  }
}

async function customerDetails(accountId) {
  const [[account]] = await db.execute(
    `SELECT a.id, a.display_name AS name, a.email, DATE_FORMAT(a.created_at, '%Y-%m-%d') AS createdAt,
      c.phone, DATE_FORMAT(c.date_of_birth, '%Y-%m-%d') AS dateOfBirth, c.city, c.address, c.preferences
     FROM accounts a JOIN customer_profiles c ON c.account_id = a.id
     WHERE a.id = ? AND a.status = 'active'`,
    [accountId]
  );
  if (!account) return null;
  const [[membership]] = await db.execute(
    `SELECT m.id AS membershipId, mt.name AS membership
     FROM memberships m JOIN membership_tiers mt ON mt.id = m.tier_id
     WHERE m.customer_id = ? AND m.starts_on <= CURRENT_DATE()
       AND (m.ends_on IS NULL OR m.ends_on >= CURRENT_DATE())
     ORDER BY m.starts_on DESC, m.id DESC LIMIT 1`,
    [accountId]
  );
  const [[{ points }]] = await db.execute(`SELECT COALESCE(SUM(pt.points_delta), 0) AS points
    FROM memberships m LEFT JOIN point_transactions pt ON pt.membership_id = m.id WHERE m.customer_id = ?`, [accountId]);
  return { ...account, membershipId: membership?.membershipId || null, membership: membership?.membership || null, points: Number(points) };
}

router.post("/register", async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = req.body?.password;
  if (!name || name.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || typeof password !== "string" || password.length < 6 || password.length > 128) {
    return res.status(400).json({ message: "Please check your name, email and password." });
  }
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const hash = await bcrypt.hash(password, 12);
    const [result] = await connection.execute(
      "INSERT INTO accounts (email, password_hash, display_name) VALUES (?, ?, ?)",
      [email, hash, name]
    );
    await connection.execute("INSERT INTO customer_profiles (account_id) VALUES (?)", [result.insertId]);
    await connection.commit();
    setSession(res, result.insertId);
    res.status(201).json({ customer: { id: result.insertId, name, email, phone: null, membershipId: null, membership: null, points: 0 } });
  } catch (error) {
    await connection.rollback();
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Email này đã được đăng ký." });
    console.error("Customer registration error:", error.message);
    res.status(500).json({ message: "Registration is temporarily unavailable." });
  } finally {
    connection.release();
  }
});

router.post("/login", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = req.body?.password;
  if (typeof password !== "string") return res.status(400).json({ message: "Email or password is incorrect." });
  try {
    const [[account]] = await db.execute(
      "SELECT a.id, a.password_hash, a.session_version AS sessionVersion FROM accounts a JOIN customer_profiles c ON c.account_id = a.id WHERE a.email = ? AND a.status = 'active'",
      [email]
    );
    if (!account || !(await bcrypt.compare(password, account.password_hash))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }
    setSession(res, account.id, account.sessionVersion);
    res.json({ customer: await customerDetails(account.id) });
  } catch (error) {
    console.error("Customer login error:", error.message);
    res.status(500).json({ message: "Sign in is temporarily unavailable." });
  }
});

router.get("/me", requireCustomer, async (req, res) => {
  try {
    const customer = await customerDetails(req.customerId);
    if (!customer) return res.status(401).json({ message: "Please sign in again." });
    res.json({ customer });
  } catch (error) {
    console.error("Customer session error:", error.message);
    res.status(500).json({ message: "Account information is temporarily unavailable." });
  }
});

router.patch("/me", requireCustomer, async (req, res) => {
  const name = req.body?.name;
  const phone = req.body?.phone;
  const dateOfBirth = req.body?.dateOfBirth;
  const city = req.body?.city;
  const address = req.body?.address;
  const preferences = req.body?.preferences;
  const validDate = !dateOfBirth || (typeof dateOfBirth === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)
    && !Number.isNaN(Date.parse(`${dateOfBirth}T00:00:00Z`))
    && new Date(`${dateOfBirth}T00:00:00Z`).toISOString().slice(0, 10) === dateOfBirth
    && dateOfBirth <= new Date().toISOString().slice(0, 10));
  if (typeof name !== "string" || !name.trim() || name.trim().length > 150
    || (phone != null && (typeof phone !== "string" || phone.length > 30))
    || !validDate
    || (city != null && (typeof city !== "string" || city.length > 120))
    || (address != null && (typeof address !== "string" || address.length > 255))
    || (preferences != null && (typeof preferences !== "string" || preferences.length > 2000))) {
    return res.status(400).json({ message: "Please check your profile details." });
  }
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute("UPDATE accounts SET display_name = ? WHERE id = ?", [name.trim(), req.customerId]);
    await connection.execute(
      "UPDATE customer_profiles SET phone = ?, date_of_birth = ?, city = ?, address = ?, preferences = ? WHERE account_id = ?",
      [
        phone?.trim() || null,
        dateOfBirth || null,
        city?.trim() || null,
        address?.trim() || null,
        preferences?.trim() || null,
        req.customerId,
      ]
    );
    await connection.commit();
    res.json({ customer: await customerDetails(req.customerId) });
  } catch (error) {
    await connection.rollback();
    console.error("Customer profile error:", error.message);
    res.status(500).json({ message: "Could not save your profile." });
  } finally { connection.release(); }
});

router.post("/password", requireCustomer, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== "string" || typeof newPassword !== "string" || newPassword.length < 12 || newPassword.length > 128 || currentPassword === newPassword) return res.status(400).json({ message: "Use a new password of at least 12 characters." });
  try {
    const [[row]] = await db.execute("SELECT password_hash FROM accounts WHERE id = ?", [req.customerId]);
    if (!row || !(await bcrypt.compare(currentPassword, row.password_hash))) return res.status(401).json({ message: "Current password is incorrect." });
    await db.execute("UPDATE accounts SET password_hash = ?, session_version = session_version + 1 WHERE id = ?", [await bcrypt.hash(newPassword, 12), req.customerId]);
    const [[{ sessionVersion }]] = await db.execute("SELECT session_version AS sessionVersion FROM accounts WHERE id = ?", [req.customerId]);
    setSession(res, req.customerId, sessionVersion);
    res.status(204).end();
  } catch (error) {
    console.error("Customer password error:", error.message);
    res.status(500).json({ message: "Could not change your password." });
  }
});

router.post("/logout", (_req, res) => {
  res.setHeader("Set-Cookie", `${cookieName}=; ${cookieOptions}; Max-Age=0`);
  res.status(204).end();
});

export default router;
