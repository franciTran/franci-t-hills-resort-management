import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const useSsl =
  process.env.DB_SSL === "true" ||
  String(process.env.DB_HOST || "").toLowerCase().endsWith(".tidbcloud.com");

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ...(useSsl ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } } : {}),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export default db;