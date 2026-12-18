import db from "./config/db.js";

export async function releaseDueRooms(connection = db) {
  const [result] = await connection.execute(`UPDATE rooms
    SET housekeeping_status = 'ready', housekeeping_ready_at = NULL
    WHERE status = 'active' AND housekeeping_status = 'cleaning'
      AND housekeeping_ready_at IS NOT NULL AND housekeeping_ready_at <= NOW()`);
  return result.affectedRows;
}
