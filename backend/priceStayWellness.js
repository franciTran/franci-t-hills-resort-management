import db from "./config/db.js";

// Proposed USD guide prices; an operator must approve them before charging guests.
const roomPrices = [
  ["fairway-room", 480],
  ["deluxe-room", 550],
  ["garden-terrace-room", 620],
  ["hillside-suite", 850],
  ["ocean-view-suite", 980],
  ["grand-fairway-suite", 1080],
  ["estate-suite", 1200],
  ["family-garden-villa", 1450],
  ["estate-villa", 1800],
];
const wellnessPrices = [
  ["Coastal Yoga", 75],
  ["Botanical Facial", 95],
  ["Signature Aroma Massage", 130],
  ["Hot Stone Therapy", 155],
  ["Deep Relaxation Ritual", 210],
];

const connection = await db.getConnection();
try {
  const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") throw new Error("Refusing to price another database.");
  const [[{ rooms, wellness, roomRates, wellnessRates }]] = await connection.query(`SELECT
    (SELECT COUNT(*) FROM room_types) AS rooms,
    (SELECT COUNT(*) FROM wellness_services) AS wellness,
    (SELECT COUNT(*) FROM room_rates) AS roomRates,
    (SELECT COUNT(*) FROM wellness_rates) AS wellnessRates`);
  if (rooms !== roomPrices.length || wellness !== wellnessPrices.length || roomRates || wellnessRates) {
    throw new Error("Room/Wellness catalogs or rates differ from the expected empty pricing state; no changes made.");
  }

  await connection.beginTransaction();
  for (const [code, amount] of roomPrices) {
    const [result] = await connection.execute(
      `INSERT INTO room_rates (room_type_id, starts_on, ends_on, amount, currency)
       SELECT id, CURRENT_DATE(), '2027-12-31', ?, 'USD' FROM room_types WHERE code = ?`,
      [amount, code]
    );
    if (result.affectedRows !== 1) throw new Error(`Room type not found: ${code}`);
  }
  for (const [name, amount] of wellnessPrices) {
    const [result] = await connection.execute(
      `INSERT INTO wellness_rates (service_id, starts_on, ends_on, amount, currency)
       SELECT id, CURRENT_DATE(), '2027-12-31', ?, 'USD' FROM wellness_services WHERE name = ?`,
      [amount, name]
    );
    if (result.affectedRows !== 1) throw new Error(`Wellness service not found: ${name}`);
  }
  await connection.commit();
  console.log("Saved proposed USD guide prices for 9 room types and 5 Wellness services.");
} catch (error) {
  await connection.rollback();
  console.error(error.message);
  process.exitCode = 1;
} finally {
  connection.release();
  await db.end();
}
