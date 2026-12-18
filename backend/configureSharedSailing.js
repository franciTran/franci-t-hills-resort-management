import db from "./config/db.js";

// Approved resort timetable: one shared sailing per day, 17:30–19:00 (property local time).
const schedule = {
  startsOn: "2026-12-15",
  endsOn: "2027-12-14",
  departsAt: "17:30:00",
  returnsAt: "19:00:00",
  capacity: 12,
  price: "50.00",
};

const connection = await db.getConnection();
try {
  const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills") throw new Error("Refusing to configure another database.");
  await connection.beginTransaction();
  const [[experience]] = await connection.execute(
    "SELECT id, price_amount, price_currency, pricing_unit FROM leisure_experiences WHERE code = 'sunset-sailing' FOR UPDATE",
  );
  if (!experience) throw new Error("Sunset Sailing catalog entry is missing.");
  const [slots] = await connection.execute(
    `SELECT id, DATE_FORMAT(starts_on, '%Y-%m-%d') AS starts_on,
      DATE_FORMAT(ends_on, '%Y-%m-%d') AS ends_on, departs_at, returns_at, capacity, is_active
      FROM sailing_daily_slots WHERE experience_id = ? FOR UPDATE`,
    [experience.id],
  );
  const alreadyConfigured = experience.price_amount === schedule.price
    && experience.price_currency === "USD" && experience.pricing_unit === "per_person"
    && slots.length === 1 && slots[0].is_active === 1
    && slots[0].starts_on === schedule.startsOn
    && slots[0].ends_on === schedule.endsOn
    && slots[0].departs_at === schedule.departsAt
    && slots[0].returns_at === schedule.returnsAt
    && slots[0].capacity === schedule.capacity;
  if (alreadyConfigured) {
    await connection.rollback();
    console.log("Shared sailing is already configured; no changes made.");
  } else {
    if (slots.length) throw new Error("An existing sailing schedule needs manual review; no changes made.");
    if (experience.price_amount !== "450.00" || experience.price_currency !== "USD" || experience.pricing_unit !== "per_charter") {
      throw new Error("Existing sailing price differs from the expected old catalog; no changes made.");
    }
    await connection.execute(
      `UPDATE leisure_experiences SET price_amount = ?, price_currency = 'USD', pricing_unit = 'per_person',
        description = ?, description_vi = ? WHERE id = ?`,
      [schedule.price, "A shared 90-minute coastal sailing that departs and returns on its published daily schedule.",
        "Chuyến du thuyền ghép khách 90 phút, rời bến và cập bến theo lịch cố định hằng ngày.", experience.id],
    );
    await connection.execute(
      `INSERT INTO sailing_daily_slots (experience_id, starts_on, ends_on, departs_at, returns_at, capacity)
        VALUES (?, ?, ?, ?, ?, ?)`,
      [experience.id, schedule.startsOn, schedule.endsOn, schedule.departsAt, schedule.returnsAt, schedule.capacity],
    );
    await connection.commit();
    console.log(`Configured one daily shared sailing ${schedule.departsAt}–${schedule.returnsAt}, ${schedule.capacity} seats, USD ${schedule.price}/person, ${schedule.startsOn} through ${schedule.endsOn}.`);
  }
} catch (error) {
  await connection.rollback();
  console.error(error.message);
  process.exitCode = 1;
} finally {
  connection.release();
  await db.end();
}
