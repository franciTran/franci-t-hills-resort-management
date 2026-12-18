import db from "./config/db.js";

// Internal inventory codes, not numbers displayed on physical doors.
const inventory = [
  ["deluxe-room", "DLX", 2],
  ["fairway-room", "FWR", 3],
  ["garden-terrace-room", "GTR", 2],
  ["hillside-suite", "HLS", 3],
  ["ocean-view-suite", "OVS", 2],
  ["estate-suite", "ETS", 3],
  ["estate-villa", "ETV", 2],
  ["grand-fairway-suite", "GFS", 3],
  ["family-garden-villa", "FGV", 2],
];

const connection = await db.getConnection();
let committed = false;
try {
  const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills") throw new Error("Refusing to configure a different database.");

  await connection.beginTransaction();
  const [types] = await connection.query("SELECT id, code FROM room_types WHERE is_active = 1 ORDER BY id FOR UPDATE");
  if (types.length !== inventory.length || inventory.some(([code]) => !types.some((type) => type.code === code))) {
    throw new Error("The active room categories no longer match the approved nine categories.");
  }
  const [[{ existing }]] = await connection.query("SELECT COUNT(*) AS existing FROM rooms");
  if (Number(existing) !== 0) throw new Error("Physical rooms already exist; inventory was not changed.");

  for (const [code, prefix, count] of inventory) {
    const roomTypeId = types.find((type) => type.code === code).id;
    for (let index = 1; index <= count; index += 1) {
      const internalCode = `${prefix}-${String(index).padStart(2, "0")}`;
      await connection.execute(
        "INSERT INTO rooms (room_type_id, room_number, status, housekeeping_status) VALUES (?, ?, 'active', 'ready')",
        [roomTypeId, internalCode],
      );
    }
  }
  await connection.commit();
  committed = true;
  console.log(`Configured ${inventory.reduce((sum, [, , count]) => sum + count, 0)} rooms across ${inventory.length} categories in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  try { if (!committed) await connection.rollback(); } finally { connection.release(); await db.end(); }
}
