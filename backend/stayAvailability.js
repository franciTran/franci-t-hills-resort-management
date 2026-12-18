import { releaseDueRooms } from "./housekeeping.js";

export async function listAvailableRooms(connection, roomTypeId, arrival, departure) {
  await releaseDueRooms();
  const [rooms] = await connection.execute(`SELECT r.id, r.room_number AS code FROM rooms r
    WHERE r.room_type_id = ? AND r.status = 'active'
      AND (? > CURRENT_DATE() OR r.housekeeping_status = 'ready')
      AND NOT EXISTS (SELECT 1 FROM room_blocks block WHERE block.room_id = r.id
        AND block.starts_on < ? AND block.ends_on > ?)
      AND NOT EXISTS (SELECT 1 FROM stay_booking_rooms br
        JOIN stay_bookings b ON b.id = br.booking_id
        WHERE br.room_id = r.id AND b.status = 'confirmed'
          AND b.arrival_date < ? AND b.departure_date > ?)
      AND NOT EXISTS (SELECT 1 FROM stay_booking_rooms in_house WHERE in_house.room_id = r.id
        AND ? <= CURRENT_DATE() AND in_house.checked_in_at IS NOT NULL AND in_house.checked_out_at IS NULL)
    ORDER BY r.room_number`,
  [roomTypeId, arrival, departure, arrival, departure, arrival, arrival]);
  return rooms;
}

export async function countAvailableRooms(connection, roomTypeId, arrival, departure) {
  return (await listAvailableRooms(connection, roomTypeId, arrival, departure)).length;
}
