import { Router } from "express";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";
import { releaseDueRooms } from "./housekeeping.js";
import { notifyActiveStaff } from "./adminNotificationHelper.js";

const router = Router();
router.use(requireAdmin);
const validId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;

async function roomContext(connection, bookingId, bookingRoomId) {
  const [[row]] = await connection.execute(`SELECT b.id AS bookingId, b.customer_id AS customerId, b.status,
    b.arrival_date <= CURRENT_DATE() AND b.departure_date > CURRENT_DATE() AS inStayDates,
    br.id AS bookingRoomId, br.room_id AS roomId, br.checked_in_at AS checkedInAt,
    br.checked_out_at AS checkedOutAt, r.room_number AS roomNumber,
    r.status AS roomStatus, r.housekeeping_status AS housekeepingStatus
    FROM stay_bookings b JOIN stay_booking_rooms br ON br.booking_id = b.id
    JOIN rooms r ON r.id = br.room_id
    WHERE b.id = ? AND br.id = ? FOR UPDATE`, [bookingId, bookingRoomId]);
  return row;
}

router.post("/:bookingId/rooms/:bookingRoomId/check-in", async (req, res) => {
  const bookingId = validId(req.params.bookingId);
  const bookingRoomId = validId(req.params.bookingRoomId);
  if (!bookingId || !bookingRoomId) return res.status(400).json({ message: "Invalid booking or room." });
  const connection = await db.getConnection(); let committed = false;
  try {
    await releaseDueRooms();
    await connection.beginTransaction();
    const room = await roomContext(connection, bookingId, bookingRoomId);
    if (!room) return res.status(404).json({ message: "Assigned room not found." });
    if (room.status !== "confirmed" || !room.inStayDates || !room.roomId || room.checkedInAt || room.checkedOutAt) {
      return res.status(409).json({ message: "This confirmed stay cannot be checked in on these dates." });
    }
    if (room.roomStatus !== "active" || room.housekeepingStatus !== "ready") {
      return res.status(409).json({ message: "The assigned room is not active and ready." });
    }
    const [[blocked]] = await connection.execute(`SELECT id FROM room_blocks WHERE room_id = ?
      AND starts_on <= CURRENT_DATE() AND ends_on > CURRENT_DATE() LIMIT 1`, [room.roomId]);
    if (blocked) return res.status(409).json({ message: "The room is blocked today." });
    const [[occupied]] = await connection.execute(`SELECT id FROM stay_booking_rooms WHERE room_id = ?
      AND checked_in_at IS NOT NULL AND checked_out_at IS NULL LIMIT 1`, [room.roomId]);
    if (occupied) return res.status(409).json({ message: "The previous guest has not checked out of this room." });
    await connection.execute("UPDATE stay_booking_rooms SET checked_in_at = NOW(), checked_in_by = ? WHERE id = ?", [req.admin.id, bookingRoomId]);
    await connection.execute(`INSERT INTO booking_status_events (stay_booking_id, old_status, new_status, actor_id, reason)
      VALUES (?, 'confirmed', 'checked_in', ?, ?)`, [bookingId, req.admin.id, `Room ${room.roomNumber}`]);
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)",
      [room.customerId, "Đã nhận phòng / Checked in", `Phòng ${room.roomNumber} của đặt chỗ #${bookingId} đã được ghi nhận nhận phòng. / Room ${room.roomNumber} for stay #${bookingId} has been checked in.`]);
    await connection.commit(); committed = true;
    res.json({ bookingId, bookingRoomId, status: "checked_in" });
  } catch (error) { console.error("Stay check-in:", error.message); res.status(500).json({ message: "Could not check in this room." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

router.post("/:bookingId/rooms/:bookingRoomId/check-out", async (req, res) => {
  const bookingId = validId(req.params.bookingId);
  const bookingRoomId = validId(req.params.bookingRoomId);
  if (!bookingId || !bookingRoomId) return res.status(400).json({ message: "Invalid booking or room." });
  const connection = await db.getConnection(); let committed = false;
  try {
    await connection.beginTransaction();
    const room = await roomContext(connection, bookingId, bookingRoomId);
    if (!room) return res.status(404).json({ message: "Assigned room not found." });
    if (room.status !== "confirmed" || !room.checkedInAt || room.checkedOutAt) {
      return res.status(409).json({ message: "This room has not been checked in or has already checked out." });
    }
    await connection.execute("UPDATE stay_booking_rooms SET checked_out_at = NOW(), checked_out_by = ? WHERE id = ?", [req.admin.id, bookingRoomId]);
    await connection.execute("UPDATE rooms SET housekeeping_status = 'cleaning', housekeeping_ready_at = DATE_ADD(NOW(), INTERVAL 45 MINUTE) WHERE id = ?", [room.roomId]);
    const [[{ remaining }]] = await connection.execute(`SELECT COUNT(*) AS remaining FROM stay_booking_rooms
      WHERE booking_id = ? AND checked_out_at IS NULL`, [bookingId]);
    const completed = Number(remaining) === 0;
    if (completed) await connection.execute("UPDATE stay_bookings SET status = 'completed' WHERE id = ?", [bookingId]);
    await connection.execute(`INSERT INTO booking_status_events (stay_booking_id, old_status, new_status, actor_id, reason)
      VALUES (?, 'confirmed', ?, ?, ?)`, [bookingId, completed ? "completed" : "room_checked_out", req.admin.id, `Room ${room.roomNumber} checked out`]);
    await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)",
      [room.customerId, "Đã trả phòng / Checked out", `Phòng ${room.roomNumber} của đặt chỗ #${bookingId} đã được ghi nhận trả phòng. / Room ${room.roomNumber} for stay #${bookingId} has been checked out.`]);
    await notifyActiveStaff(
      connection,
      "Yêu cầu dọn phòng / Housekeeping Required",
      `Phòng ${room.roomNumber} vừa trả phòng (mã #${bookingId}), cần dọn dẹp để sẵn sàng đón khách mới. / Room ${room.roomNumber} has checked out (stay #${bookingId}) and requires housekeeping.`
    );
    await connection.commit(); committed = true;
    res.json({ bookingId, bookingRoomId, status: completed ? "completed" : "room_checked_out" });
  } catch (error) { console.error("Stay check-out:", error.message); res.status(500).json({ message: "Could not check out this room." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

export default router;
