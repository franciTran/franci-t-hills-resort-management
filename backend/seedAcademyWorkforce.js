import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import db from "./config/db.js";
import { chooseInstructor, assignInstructor } from "./academyAutoScheduling.js";

// Named project fixtures. The .example addresses cannot receive mail and their
// random passwords are discarded. Replace with verified staff records for operation.
const instructors = [
  ["Trần Minh Khôi", "tran.minh.khoi"],
  ["Nguyễn Hoàng Nam", "nguyen.hoang.nam"],
  ["Lê Quốc Bảo", "le.quoc.bao"],
  ["Phạm Đức Anh", "pham.duc.anh"],
  ["Võ Gia Huy", "vo.gia.huy"],
  ["Bùi Thanh Tùng", "bui.thanh.tung"],
  ["Đặng Nhật Minh", "dang.nhat.minh"],
  ["Hồ Quang Huy", "ho.quang.huy"],
  ["Dương Tuấn Kiệt", "duong.tuan.kiet"],
  ["Đỗ Anh Khoa", "do.anh.khoa"],
];
const therapists = [
  ["Nguyễn Ngọc Linh", "nguyen.ngoc.linh"],
  ["Trần Thảo Vy", "tran.thao.vy"],
  ["Lê Mỹ Duyên", "le.my.duyen"],
  ["Phạm Khánh An", "pham.khanh.an"],
];
const golfOperations = [
  ["Nguyễn Hữu Phúc", "nguyen.huu.phuc"],
  ["Lâm Thành Đạt", "lam.thanh.dat"],
  ["Võ Minh Quân", "vo.minh.quan"],
];
const resortServices = [
  ["Lê Thu Hà", "le.thu.ha", "Lễ tân"],
  ["Đặng Bảo Ngọc", "dang.bao.ngoc", "Nhà hàng"],
  ["Phan Quốc Việt", "phan.quoc.viet", "Buồng phòng"],
];
const people = [
  ...instructors.map(([name, emailPart], index) => ({
    name, email: `${emailPart}@francit-hills.example`,
    legacyEmail: `academy-demo-${String(index + 1).padStart(2, "0")}@example.invalid`,
    role: "instructor", title: "Giảng viên Golf", auto: true,
  })),
  ...therapists.map(([name, emailPart], index) => ({
    name, email: `${emailPart}@francit-hills.example`,
    legacyEmail: `spa-demo-${String(index + 1).padStart(2, "0")}@example.invalid`,
    role: "therapist", title: "Chuyên viên Spa", auto: false,
  })),
  ...golfOperations.map(([name, emailPart], index) => ({
    name, email: `${emailPart}@francit-hills.example`,
    legacyEmail: `golf-operations-demo-${String(index + 1).padStart(2, "0")}@example.invalid`,
    role: "golf_operations", title: "Vận hành Golf", auto: false,
  })),
  ...resortServices.map(([name, emailPart, service], index) => ({
    name, email: `${emailPart}@francit-hills.example`,
    legacyEmail: `resort-service-demo-${String(index + 1).padStart(2, "0")}@example.invalid`,
    role: "resort_staff", title: `Nhân viên ${service}`, auto: false,
  })),
];

const requestId = process.argv.find((arg) => arg.startsWith("--request="))?.slice(10);
if (requestId && (!Number.isSafeInteger(Number(requestId)) || Number(requestId) < 1)) {
  throw new Error("Use a positive request ID, for example --request=52.");
}

const connection = await db.getConnection();
let committed = false;
try {
  const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") throw new Error("Refusing to seed a different database.");
  const [[admin]] = await connection.query(`SELECT a.id FROM accounts a
    JOIN account_roles ar ON ar.account_id = a.id JOIN roles r ON r.id = ar.role_id
    WHERE r.code = 'admin' AND a.status = 'active' ORDER BY a.id LIMIT 1`);
  if (!admin) throw new Error("An active administrator is required for the demo workforce.");
  await connection.beginTransaction();
  let created = 0;
  let renamed = 0;
  for (const person of people) {
    const [[existing]] = await connection.execute("SELECT id FROM accounts WHERE email = ?", [person.email]);
    if (existing) continue;
    const [[legacy]] = await connection.execute("SELECT id FROM accounts WHERE email = ? FOR UPDATE", [person.legacyEmail]);
    if (legacy) {
      await connection.execute("UPDATE accounts SET email = ?, display_name = ? WHERE id = ?",
        [person.email, person.name, legacy.id]);
      await connection.execute("UPDATE staff_profiles SET job_title = ? WHERE account_id = ?",
        [person.title, legacy.id]);
      await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details)
        VALUES (?, 'staff.fixture_renamed', 'accounts', ?, ?)`,
      [admin.id, String(legacy.id), JSON.stringify({ displayName: person.name })]);
      renamed++;
      continue;
    }
    const passwordHash = await bcrypt.hash(randomBytes(32).toString("base64url"), 12);
    const [account] = await connection.execute(`INSERT INTO accounts
      (email, password_hash, display_name, status) VALUES (?, ?, ?, 'active')`,
    [person.email, passwordHash, person.name]);
    await connection.execute(`INSERT INTO staff_profiles
      (account_id, job_title, academy_auto_schedule) VALUES (?, ?, ?)`,
    [account.insertId, person.title, person.auto ? 1 : 0]);
    const [[role]] = await connection.execute("SELECT id FROM roles WHERE code = ?", [person.role]);
    if (!role) throw new Error(`Missing role: ${person.role}`);
    await connection.execute("INSERT INTO account_roles (account_id, role_id) VALUES (?, ?)", [account.insertId, role.id]);
    await connection.execute(`INSERT INTO staff_invitations
      (account_id, token_hash, expires_at, accepted_at, created_by)
      VALUES (?, ?, NOW(), NOW(), ?)`,
    [account.insertId, createHash("sha256").update(randomBytes(32)).digest("hex"), admin.id]);
    await connection.execute(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details)
      VALUES (?, 'demo.staff_seeded', 'accounts', ?, ?)`,
    [admin.id, String(account.insertId), JSON.stringify({ role: person.role, autoSchedule: person.auto })]);
    created++;
  }
  let assigned = null;
  if (requestId) {
    const [[request]] = await connection.execute(`SELECT b.id, b.customer_id AS customerId, b.status,
      DATE_FORMAT(b.preferred_at, '%Y-%m-%d') AS lessonDate,
      DATE_FORMAT(b.preferred_at, '%H:%i') AS lessonTime,
      p.duration_minutes AS durationMinutes
      FROM academy_requests b JOIN academy_programs p ON p.id = b.program_id
      WHERE b.id = ? FOR UPDATE`, [Number(requestId)]);
    if (!request || request.status !== "requested") throw new Error(`Academy request #${requestId} is not pending.`);
    const choice = await chooseInstructor(connection, request.lessonDate, request.lessonTime, request.durationMinutes);
    if (!choice) throw new Error(`No instructor is available for Academy request #${requestId}.`);
    await assignInstructor(connection, choice, request.customerId, request.id);
    assigned = { requestId: request.id, instructor: choice.name, startsAt: choice.startsAt };
  }
  await connection.commit();
  committed = true;
  console.log(JSON.stringify({ databaseName, created, renamed, existing: people.length - created - renamed, assigned }));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (!committed) await connection.rollback();
  connection.release();
  await db.end();
}
