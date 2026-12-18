import db from "./config/db.js";

export const aiToolDeclarations = [
  { name: "check_room_availability", description: "Check real physical rooms available for a room type and an exact stay date range. Never use without dates supplied by the guest.", parameters: { type: "OBJECT", properties: { roomTypeCode: { type: "STRING", description: "Exact room type code from the live catalog" }, arrival: { type: "STRING", description: "YYYY-MM-DD arrival" }, departure: { type: "STRING", description: "YYYY-MM-DD departure" } }, required: ["roomTypeCode", "arrival", "departure"] } },
  { name: "check_golf_tee_times", description: "Check future open tee times with enough remaining capacity for the requested group.", parameters: { type: "OBJECT", properties: { courseId: { type: "STRING", description: "Exact golf course ID from the live catalog" }, date: { type: "STRING", description: "YYYY-MM-DD golf date" }, players: { type: "INTEGER", description: "Number of players, 1 to 8" } }, required: ["courseId", "date", "players"] } },
  { name: "get_my_reservations", description: "Show only the authenticated guest's most recent reservations. No argument can select another customer.", parameters: { type: "OBJECT", properties: {} } },
];

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function executeAiBusinessTool(name, args, customerId) {
  if (!args || typeof args !== "object" || Array.isArray(args)) return { error: "Invalid tool arguments." };
  if (name === "check_room_availability") {
    const { roomTypeCode, arrival, departure } = args;
    if (typeof roomTypeCode !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(roomTypeCode) || !validDate(arrival) || !validDate(departure) || departure <= arrival) return { error: "A valid room type and arrival/departure dates are required." };
    const [[clock]] = await db.execute("SELECT DATE_FORMAT(CURRENT_DATE(), '%Y-%m-%d') AS today");
    if (arrival < clock.today) return { error: "The arrival date has already passed." };
    const [[type]] = await db.execute("SELECT id, code, name, name_vi AS nameVI FROM room_types WHERE code = ? AND is_active = 1", [roomTypeCode]);
    if (!type) return { error: "Room type not found in the active catalog." };
    const [rooms] = await db.execute(`SELECT r.room_number AS code FROM rooms r
      WHERE r.room_type_id = ? AND r.status = 'active'
        AND (? > CURRENT_DATE() OR r.housekeeping_status = 'ready')
        AND NOT EXISTS (SELECT 1 FROM room_blocks block WHERE block.room_id = r.id AND block.starts_on < ? AND block.ends_on > ?)
        AND NOT EXISTS (SELECT 1 FROM stay_booking_rooms br JOIN stay_bookings b ON b.id = br.booking_id
          WHERE br.room_id = r.id AND b.status = 'confirmed' AND b.arrival_date < ? AND b.departure_date > ?)
        AND NOT EXISTS (SELECT 1 FROM stay_booking_rooms occupied WHERE occupied.room_id = r.id
          AND ? <= CURRENT_DATE() AND occupied.checked_in_at IS NOT NULL AND occupied.checked_out_at IS NULL)
      ORDER BY r.room_number LIMIT 50`, [type.id, arrival, departure, arrival, departure, arrival, arrival]);
    return { roomType: { code: type.code, name: type.nameVI || type.name }, arrival, departure, availableCount: rooms.length, roomCodes: rooms.map((room) => room.code), note: "Current availability only; a booking is not held until confirmed by the resort." };
  }
  if (name === "check_golf_tee_times") {
    const { courseId, date, players } = args;
    if (typeof courseId !== "string" || !/^[A-Za-z0-9_-]{1,60}$/.test(courseId) || !validDate(date) || !Number.isSafeInteger(players) || players < 1 || players > 8) return { error: "A valid course ID, date and 1–8 players are required." };
    const [[course]] = await db.execute("SELECT id, name, name_vi AS nameVI FROM golf_courses WHERE id = ? AND is_active = 1", [courseId]);
    if (!course) return { error: "Golf course not found in the active catalog." };
    const [slots] = await db.execute(`SELECT t.id, DATE_FORMAT(t.starts_at, '%H:%i') AS time,
      t.capacity - COALESCE(SUM(b.player_count), 0) AS remaining
      FROM tee_times t LEFT JOIN golf_bookings b ON b.tee_time_id = t.id AND b.status = 'confirmed'
      WHERE t.course_id = ? AND DATE(t.starts_at) = ? AND t.starts_at > NOW() AND t.status = 'open'
      GROUP BY t.id HAVING remaining >= ? ORDER BY t.starts_at LIMIT 30`, [courseId, date, players]);
    return { course: course.nameVI || course.name, date, players, teeTimes: slots.map((slot) => ({ time: slot.time, remaining: Number(slot.remaining) })), note: "Current availability only; the tee time is not held until confirmed." };
  }
  if (name === "get_my_reservations") {
    if (!customerId) return { error: "Sign in to your customer account to view your reservations." };
    const [rows] = await db.execute(`SELECT DISTINCT type, id, service, serviceVI, scheduledDate, status, createdAt FROM (
      SELECT 'stay' AS type, b.id, t.name AS service, t.name_vi AS serviceVI, DATE_FORMAT(b.arrival_date, '%Y-%m-%d') AS scheduledDate, b.status, b.created_at AS createdAt FROM stay_bookings b JOIN stay_booking_rooms br ON br.booking_id = b.id JOIN room_types t ON t.id = br.room_type_id WHERE b.customer_id = ?
      UNION ALL SELECT 'golf', b.id, c.name, c.name_vi, DATE_FORMAT(b.preferred_date, '%Y-%m-%d'), b.status, b.created_at FROM golf_bookings b JOIN golf_courses c ON c.id = b.course_id WHERE b.customer_id = ?
      UNION ALL SELECT 'wellness', b.id, s.name, s.name_vi, DATE_FORMAT(b.preferred_at, '%Y-%m-%d'), b.status, b.created_at FROM wellness_bookings b JOIN wellness_services s ON s.id = b.service_id WHERE b.customer_id = ?
      UNION ALL SELECT 'dining', b.id, a.name, a.name_vi, DATE_FORMAT(b.preferred_at, '%Y-%m-%d'), b.status, b.created_at FROM dining_bookings b JOIN dining_areas a ON a.id = b.area_id WHERE b.customer_id = ?
      UNION ALL SELECT 'leisure', b.id, e.name, e.name_vi, DATE_FORMAT(b.preferred_at, '%Y-%m-%d'), b.status, b.created_at FROM leisure_bookings b JOIN leisure_experiences e ON e.id = b.experience_id WHERE b.customer_id = ?
      UNION ALL SELECT 'academy', b.id, p.name, p.name_vi, DATE_FORMAT(b.preferred_at, '%Y-%m-%d'), b.status, b.created_at FROM academy_requests b JOIN academy_programs p ON p.id = b.program_id WHERE b.customer_id = ?
    ) bookings ORDER BY createdAt DESC LIMIT 12`, Array(6).fill(customerId));
    return { reservations: rows, note: "These are this signed-in customer's reservations only. Status is current at the time of lookup." };
  }
  return { error: "This business operation is not available to the AI assistant." };
}
