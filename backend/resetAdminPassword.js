import bcrypt from "bcrypt";
import dotenv from "dotenv";
import db from "./config/db.js";

dotenv.config();

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email || typeof password !== "string" || password.length < 12 || password.length > 128) {
  console.error("Provide ADMIN_EMAIL and a new ADMIN_PASSWORD of 12–128 characters.");
  process.exitCode = 1;
} else {
  const connection = await db.getConnection();
  let committed = false;
  try {
    const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
    if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") throw new Error("Refusing to reset Admin outside francit_hills.");
    await connection.beginTransaction();
    const [[admin]] = await connection.execute(
      `SELECT a.id FROM accounts a JOIN staff_profiles s ON s.account_id = a.id
       JOIN account_roles ar ON ar.account_id = a.id
       JOIN roles r ON r.id = ar.role_id AND r.code = 'admin'
       WHERE a.email = ? AND a.status = 'active' FOR UPDATE`, [email]
    );
    if (!admin) throw new Error("Active administrator account not found; no password changed.");
    await connection.execute("UPDATE accounts SET password_hash = ?, session_version = session_version + 1 WHERE id = ?", [await bcrypt.hash(password, 12), admin.id]);
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id) VALUES (?, 'admin.password_reset_local', 'accounts', ?)",
      [admin.id, String(admin.id)]
    );
    await connection.commit();
    committed = true;
    console.log(`Password updated for ${email}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    if (!committed) await connection.rollback();
    connection.release();
    await db.end();
  }
}
