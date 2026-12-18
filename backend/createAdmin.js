import bcrypt from "bcrypt";
import dotenv from "dotenv";
import db from "./config/db.js";

dotenv.config();

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const name = process.env.ADMIN_NAME?.trim();
const password = process.env.ADMIN_PASSWORD;
if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || name.length > 150 || !password || password.length < 12 || password.length > 128) {
  console.error("Set ADMIN_EMAIL, ADMIN_NAME and a unique ADMIN_PASSWORD of at least 12 characters for this one-time setup.");
  process.exitCode = 1;
} else {
  const connection = await db.getConnection();
  try {
    const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
    if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") throw new Error("Refusing to create Admin outside francit_hills.");
    await connection.beginTransaction();
    const [[existing]] = await connection.execute("SELECT id FROM accounts WHERE email = ?", [email]);
    if (existing) throw new Error("Email already exists; refusing to change an existing account.");
    const hash = await bcrypt.hash(password, 12);
    const [result] = await connection.execute("INSERT INTO accounts (email, password_hash, display_name) VALUES (?, ?, ?)", [email, hash, name]);
    await connection.execute("INSERT INTO staff_profiles (account_id, job_title) VALUES (?, 'Administrator')", [result.insertId]);
    await connection.execute("INSERT INTO roles (code, name) VALUES ('admin', 'Administrator') ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)");
    const [[role]] = await connection.execute("SELECT id FROM roles WHERE code = 'admin'");
    await connection.execute("INSERT INTO account_roles (account_id, role_id) VALUES (?, ?)", [result.insertId, role.id]);
    await connection.commit();
    console.log(`Administrator account created for ${email}.`);
  } catch (error) {
    await connection.rollback();
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    connection.release();
    await db.end();
  }
}
