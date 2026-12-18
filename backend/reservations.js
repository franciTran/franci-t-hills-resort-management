import { Router } from "express";
import db from "./config/db.js";
import { golfPhaseSql } from "./golfRoundPhase.js";
import { academyPhaseSql } from "./academyPhase.js";
import { requireCustomer } from "./customerAuth.js";
import { notifyActiveStaff } from "./adminNotificationHelper.js";
import { listAvailableRooms } from "./stayAvailability.js";
import { chooseInstructor, assignInstructor } from "./academyAutoScheduling.js";
import { sailingLocalNow } from "./sailingClock.js";

const router = Router();
router.use(requireCustomer);

function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value && value >= new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
}

function isTime(value) {
  if (typeof value !== "string" || !/^\d{2}:\d{2}$/.test(value)) return false;
  const [hour, minute] = value.split(":").map(Number);
  return hour < 24 && minute < 60;
}

function isFutureBangkokTime(date, time) {
  return new Date(`${date}T${time}:00+07:00`).getTime() > Date.now();
}
const diningTime = (value) => typeof value === "string" && /^(17:(00|30)|18:(00|30)|19:(00|30)|20:00)$/.test(value);

const text = (value, limit) => typeof value === "string" && value.trim().length <= limit ? value.trim() : null;

export async function createReservationRequest(req, res) {
  const data = req.body || {};
  const type = data.type;
  const notes = text(data.notes || "", 2000);
  if (notes === null || !["stay", "golf", "wellness", "dining", "leisure", "academy"].includes(type)) return res.status(400).json({ message: "Invalid reservation request." });

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    let bookingId;
    let foreignKey;
    let academyChoice = null;
    let bookingStatus = "requested";

    if (type === "stay") {
      const roomCount = Number(data.roomCount);
      const guests = Number(data.guests);
      const preferredRoomCode = data.preferredRoomCode || null;
      if (!isDate(data.arrival) || !isDate(data.departure) || data.departure <= data.arrival || typeof data.roomTypeCode !== "string" || !Number.isInteger(roomCount) || roomCount < 1 || roomCount > 6 || !Number.isInteger(guests) || guests < roomCount) {
        return res.status(400).json({ message: "Invalid stay dates, room count or guest count." });
      }
      if (preferredRoomCode && (typeof preferredRoomCode !== "string" || preferredRoomCode.length > 80 || roomCount !== 1)) {
        return res.status(400).json({ message: "Choose one room when requesting a specific room." });
      }
      const [[roomType]] = await connection.execute("SELECT id, capacity FROM room_types WHERE code = ? AND is_active = 1", [data.roomTypeCode]);
      if (!roomType || (roomType.capacity && guests > roomType.capacity * roomCount)) return res.status(400).json({ message: "Room type or guest count is unavailable." });
      const availableRooms = await listAvailableRooms(connection, roomType.id, data.arrival, data.departure);
      if (availableRooms.length < roomCount) return res.status(409).json({ message: "Not enough physical rooms are available for these dates. Choose another room type or dates." });
      const preferredRoom = preferredRoomCode && availableRooms.find((room) => room.code === preferredRoomCode);
      if (preferredRoomCode && !preferredRoom) return res.status(409).json({ message: "The selected room is unavailable for these dates. Choose another room or dates." });
      const [booking] = await connection.execute("INSERT INTO stay_bookings (customer_id, arrival_date, departure_date, notes) VALUES (?, ?, ?, ?)", [req.customerId, data.arrival, data.departure, notes]);
      bookingId = booking.insertId;
      foreignKey = "stay_booking_id";
      const base = Math.floor(guests / roomCount);
      const remainder = guests % roomCount;
      for (let index = 0; index < roomCount; index++) {
        await connection.execute("INSERT INTO stay_booking_rooms (booking_id, room_type_id, preferred_room_id, guests) VALUES (?, ?, ?, ?)", [bookingId, roomType.id, preferredRoom?.id || null, base + (index < remainder ? 1 : 0)]);
      }
    } else if (type === "golf") {
      const players = Number(data.players);
      const addOnIds = data.addOnIds || [];
      if (typeof data.courseId !== "string" || !isDate(data.date) || !isTime(data.time) || !isFutureBangkokTime(data.date, data.time) || !Number.isInteger(players) || players < 1 || players > 8 || !Array.isArray(addOnIds) || addOnIds.length > 3 || addOnIds.some((id) => typeof id !== "string") || new Set(addOnIds).size !== addOnIds.length) {
        return res.status(400).json({ message: "Invalid golf request." });
      }
      const [[course]] = await connection.execute("SELECT id FROM golf_courses WHERE id = ? AND is_active = 1", [data.courseId]);
      if (!course) return res.status(400).json({ message: "Golf course is unavailable." });
      const [[slot]] = await connection.execute(`SELECT t.id, t.capacity - COALESCE(SUM(b.player_count), 0) AS remaining
        FROM tee_times t LEFT JOIN golf_bookings b ON b.tee_time_id = t.id AND b.status = 'confirmed'
        WHERE t.course_id = ? AND t.starts_at = ? AND t.starts_at > NOW() AND t.status = 'open'
        GROUP BY t.id`, [course.id, `${data.date} ${data.time}:00`]);
      if (!slot || Number(slot.remaining) < players) return res.status(409).json({ message: "This Tee Time is unavailable for your group. Choose another time." });
      const [[existing]] = await connection.execute(`SELECT id FROM golf_bookings WHERE customer_id = ?
        AND course_id = ? AND preferred_date = ? AND preferred_time = ? AND status IN ('requested', 'confirmed')
        ORDER BY id DESC LIMIT 1`, [req.customerId, course.id, data.date, `${data.time}:00`]);
      if (existing) return res.status(409).json({ message: "You already have an active request for this course and Tee Time." });
      for (const id of addOnIds) {
        const [[addon]] = await connection.execute("SELECT id FROM golf_addons WHERE id = ? AND is_active = 1", [id]);
        if (!addon) return res.status(400).json({ message: "Golf add-on is unavailable." });
      }
      const [booking] = await connection.execute("INSERT INTO golf_bookings (customer_id, course_id, preferred_date, preferred_time, player_count, notes) VALUES (?, ?, ?, ?, ?, ?)", [req.customerId, course.id, data.date, data.time || null, players, notes]);
      bookingId = booking.insertId;
      foreignKey = "golf_booking_id";
      for (const id of addOnIds) await connection.execute("INSERT INTO golf_booking_addons (booking_id, addon_id) VALUES (?, ?)", [bookingId, id]);
    } else if (type === "wellness") {
      const selectedActivityId = data.activityId != null && data.activityId !== "" ? Number(data.activityId) : null;
      const selectedRoomId = data.roomId != null && data.roomId !== "" ? Number(data.roomId) : null;
      if (!isDate(data.date) || !isTime(data.time) || !Number.isInteger(Number(data.serviceId))
        || (selectedActivityId !== null && (!Number.isSafeInteger(selectedActivityId) || selectedActivityId < 1))
        || (selectedRoomId !== null && (!Number.isSafeInteger(selectedRoomId) || selectedRoomId < 1))) {
        return res.status(400).json({ message: "Invalid Wellness request." });
      }
      if (!isFutureBangkokTime(data.date, data.time)) {
        return res.status(400).json({ message: "Choose a future Wellness appointment time." });
      }
      const [[service]] = await connection.execute(
        "SELECT id, category, COALESCE(duration_minutes, 60) AS durationMinutes FROM wellness_services WHERE id = ? AND is_active = 1",
        [data.serviceId]
      );
      if (!service) return res.status(400).json({ message: "Wellness service is unavailable." });
      let durationMinutes = Number(service.durationMinutes);
      if (selectedActivityId !== null) {
        const [[activity]] = await connection.execute(
          "SELECT id, duration_minutes AS durationMinutes FROM wellness_activities WHERE id = ? AND service_id = ? AND is_active = 1",
          [selectedActivityId, service.id]
        );
        if (!activity) return res.status(409).json({ message: "Selected treatment option is unavailable." });
        if (activity.durationMinutes) durationMinutes = Number(activity.durationMinutes);
      }
      const preferredAt = `${data.date} ${data.time}:00`;
      if (selectedRoomId !== null) {
        const [[room]] = await connection.execute(
          "SELECT id, service_category AS serviceCategory, is_active AS isActive FROM wellness_rooms WHERE id = ? FOR UPDATE",
          [selectedRoomId]
        );
        if (!room || !room.isActive || (room.serviceCategory && room.serviceCategory !== service.category)) {
          return res.status(409).json({ message: "Selected treatment room or space is unavailable for this service." });
        }
        const [[overlap]] = await connection.execute(
          `SELECT b.id FROM wellness_bookings b
           JOIN wellness_services s ON s.id = b.service_id
           LEFT JOIN wellness_activities a ON a.id = b.activity_id
           WHERE b.wellness_room_id = ? AND b.status IN ('confirmed', 'requested')
             AND b.preferred_at < DATE_ADD(?, INTERVAL ? MINUTE)
             AND DATE_ADD(b.preferred_at, INTERVAL COALESCE(a.duration_minutes, s.duration_minutes, 60) MINUTE) > ?
           LIMIT 1`,
          [selectedRoomId, preferredAt, durationMinutes, preferredAt]
        );
        if (overlap) {
          return res.status(409).json({ message: "This treatment space is already reserved during that time. Please choose another space or time." });
        }
      }
      const [booking] = await connection.execute(
        "INSERT INTO wellness_bookings (customer_id, service_id, activity_id, wellness_room_id, preferred_at, notes) VALUES (?, ?, ?, ?, ?, ?)",
        [req.customerId, service.id, selectedActivityId, selectedRoomId, preferredAt, notes]
      );
      bookingId = booking.insertId;
      foreignKey = "wellness_booking_id";
    } else if (type === "dining") {
      const partySize = Number(data.partySize);
      const selectedTableId = data.tableId != null && data.tableId !== "" ? Number(data.tableId) : null;
      if (!isDate(data.date) || !diningTime(data.time) || !isFutureBangkokTime(data.date, data.time) || !Number.isInteger(Number(data.areaId)) || !Number.isInteger(partySize) || partySize < 1 || partySize > 30 || text(data.occasion || "", 100) === null || (selectedTableId !== null && (!Number.isSafeInteger(selectedTableId) || selectedTableId < 1))) return res.status(400).json({ message: "Choose an upcoming dining time between 17:00 and 20:00 in 30-minute steps." });
      const [[area]] = await connection.execute("SELECT id, min_party_size, max_party_size FROM dining_areas WHERE id = ? AND is_active = 1", [data.areaId]);
      if (!area || (area.min_party_size && partySize < area.min_party_size) || (area.max_party_size && partySize > area.max_party_size)) return res.status(400).json({ message: "Dining area is unavailable for this party." });
      const preferredAt = `${data.date} ${data.time}:00`;
      if (selectedTableId !== null) {
        const [[table]] = await connection.execute(
          "SELECT id, area_id AS areaId, seats, status FROM dining_tables WHERE id = ? FOR UPDATE",
          [selectedTableId]
        );
        if (!table || table.areaId !== area.id || table.status !== "available" || Number(table.seats) < partySize) {
          return res.status(409).json({ message: "Selected table is unavailable or does not have enough seats." });
        }
        const [[overlap]] = await connection.execute(
          `SELECT id FROM dining_bookings
           WHERE table_id = ? AND status IN ('confirmed', 'requested')
             AND preferred_at < DATE_ADD(?, INTERVAL 120 MINUTE)
             AND DATE_ADD(preferred_at, INTERVAL 120 MINUTE) > ?
           LIMIT 1`,
          [selectedTableId, preferredAt, preferredAt]
        );
        if (overlap) {
          return res.status(409).json({ message: "This table is already reserved during that period. Please choose another table or time." });
        }
      } else {
        const [[{ totalTables }]] = await connection.execute(
          "SELECT COUNT(*) AS totalTables FROM dining_tables WHERE area_id = ? AND status = 'available'",
          [area.id]
        );
        if (Number(totalTables) > 0) {
          const [[{ freeTables }]] = await connection.execute(
            `SELECT COUNT(*) AS freeTables
             FROM dining_tables t
             WHERE t.area_id = ? AND t.status = 'available' AND t.seats >= ?
               AND NOT EXISTS (
                 SELECT 1 FROM dining_bookings b
                 WHERE b.table_id = t.id
                   AND b.status IN ('confirmed', 'requested')
                   AND b.preferred_at < DATE_ADD(?, INTERVAL 120 MINUTE)
                   AND DATE_ADD(b.preferred_at, INTERVAL 120 MINUTE) > ?
               )`,
            [area.id, partySize, preferredAt, preferredAt]
          );
          const [[{ pendingOverlap }]] = await connection.execute(
            `SELECT COUNT(*) AS pendingOverlap
             FROM dining_bookings
             WHERE area_id = ? AND table_id IS NULL AND status = 'requested'
               AND preferred_at < DATE_ADD(?, INTERVAL 120 MINUTE)
               AND DATE_ADD(preferred_at, INTERVAL 120 MINUTE) > ?`,
            [area.id, preferredAt, preferredAt]
          );
          if (Number(freeTables) <= Number(pendingOverlap)) {
            return res.status(409).json({ message: "No table is available in this dining area for your selected time. Please choose another time or area." });
          }
        }
      }
      const [booking] = await connection.execute("INSERT INTO dining_bookings (customer_id, area_id, table_id, preferred_at, party_size, occasion, notes) VALUES (?, ?, ?, ?, ?, ?, ?)", [req.customerId, area.id, selectedTableId, preferredAt, partySize, data.occasion || null, notes]);
      bookingId = booking.insertId;
      foreignKey = "dining_booking_id";
    } else if (type === "leisure") {
      if (!isDate(data.date) || !Number.isInteger(Number(data.experienceId))) return res.status(400).json({ message: "Invalid experience request." });
      const [[experience]] = await connection.execute("SELECT id, code, pricing_unit AS pricingUnit FROM leisure_experiences WHERE id = ? AND is_active = 1", [data.experienceId]);
      if (!experience) return res.status(400).json({ message: "Experience is unavailable." });
      let sailingSlotId = null;
      let passengerCount = 1;
      let requestedTime = data.time;
      if (experience.code === "sunset-sailing") {
        if (experience.pricingUnit !== "per_person") return res.status(409).json({ message: "Sailing seat price has not been configured yet." });
        sailingSlotId = Number(data.sailingSlotId);
        passengerCount = Number(data.passengers);
        if (!Number.isSafeInteger(sailingSlotId) || sailingSlotId < 1 || !Number.isInteger(passengerCount) || passengerCount < 1 || passengerCount > 500) {
          return res.status(400).json({ message: "Choose a sailing departure and valid passenger count." });
        }
        const [[slot]] = await connection.execute(`SELECT id, DATE_FORMAT(departs_at, '%H:%i') AS departure, capacity
          FROM sailing_daily_slots WHERE id = ? AND experience_id = ? AND is_active = 1
          AND ? BETWEEN starts_on AND ends_on FOR UPDATE`, [sailingSlotId, experience.id, data.date]);
        const localNow = await sailingLocalNow(connection);
        if (!slot || `${data.date} ${slot.departure}:00` <= localNow) return res.status(409).json({ message: "This sailing departure has closed. Choose another trip." });
        const [[sameTrip]] = await connection.execute(`SELECT id, status FROM leisure_bookings
          WHERE customer_id = ? AND sailing_slot_id = ? AND DATE(preferred_at) = ?
            AND status IN ('requested', 'confirmed') LIMIT 1`, [req.customerId, sailingSlotId, data.date]);
        if (sameTrip) return res.status(200).json({ type: "leisure", id: sameTrip.id, status: sameTrip.status, existing: true });
        const [[{ reserved }]] = await connection.execute(`SELECT COALESCE(SUM(passenger_count), 0) AS reserved
          FROM leisure_bookings WHERE sailing_slot_id = ? AND DATE(preferred_at) = ? AND status IN ('requested', 'confirmed')`, [sailingSlotId, data.date]);
        if (Number(slot.capacity) - Number(reserved) < passengerCount) return res.status(409).json({ message: "Not enough seats remain on this sailing." });
        requestedTime = slot.departure;
      } else if (!isTime(requestedTime) || !isFutureBangkokTime(data.date, requestedTime)) {
        return res.status(400).json({ message: "Choose a future experience time." });
      }
      const [[existing]] = await connection.execute(`SELECT id, status FROM leisure_bookings
        WHERE customer_id = ? AND experience_id = ? AND preferred_at = ? AND status IN ('requested', 'confirmed') LIMIT 1`,
      [req.customerId, experience.id, `${data.date} ${requestedTime}:00`]);
      if (existing) return res.status(200).json({ type: "leisure", id: existing.id, status: existing.status, existing: true });
      const [booking] = await connection.execute(`INSERT INTO leisure_bookings
        (customer_id, experience_id, preferred_at, sailing_slot_id, passenger_count, notes) VALUES (?, ?, ?, ?, ?, ?)`,
      [req.customerId, experience.id, `${data.date} ${requestedTime}:00`, sailingSlotId, passengerCount, notes]);
      bookingId = booking.insertId;
      foreignKey = "leisure_booking_id";
    } else {
      const participants = Number(data.participants);
      if (!isDate(data.date) || !isTime(data.time) || typeof data.programId !== "string" || !Number.isInteger(participants) || participants < 1 || participants > 4 || text(data.skillLevel || "", 40) === null || text(data.lessonFormat || "", 40) === null) return res.status(400).json({ message: "Invalid Golf Academy request." });
      if (!isFutureBangkokTime(data.date, data.time)) return res.status(400).json({ message: "Choose a future lesson time." });
      // Serialize requests from this customer before checking for an existing lesson.
      await connection.execute("SELECT id FROM accounts WHERE id = ? FOR UPDATE", [req.customerId]);
      const [[program]] = await connection.execute("SELECT id, duration_minutes AS durationMinutes FROM academy_programs WHERE id = ? AND is_active = 1", [data.programId]);
      if (!program) return res.status(400).json({ message: "Golf Academy program is unavailable." });
      const [[existing]] = await connection.execute(`SELECT id, status FROM academy_requests
        WHERE customer_id = ? AND program_id = ? AND preferred_at = ?
          AND status IN ('requested', 'confirmed') ORDER BY id LIMIT 1`,
      [req.customerId, program.id, `${data.date} ${data.time}:00`]);
      if (existing) return res.status(200).json({ type: "academy", id: existing.id, status: existing.status, existing: true });
      const [[{ autoPool }]] = await connection.execute(`SELECT COUNT(*) AS autoPool FROM staff_profiles sp
        JOIN accounts a ON a.id = sp.account_id
        JOIN account_roles ar ON ar.account_id = a.id
        JOIN roles r ON r.id = ar.role_id AND r.code = 'instructor'
        JOIN staff_invitations i ON i.account_id = a.id AND i.accepted_at IS NOT NULL
        WHERE sp.academy_auto_schedule = 1 AND a.status = 'active'`);
      if (autoPool) {
        if (!program.durationMinutes) return res.status(409).json({ message: "This lesson does not have a configured duration." });
        academyChoice = await chooseInstructor(connection, data.date, data.time, program.durationMinutes);
        if (!academyChoice) return res.status(409).json({ message: "No instructor is free for this lesson. Choose another time between 07:00 and 20:00." });
      }
      const [booking] = await connection.execute("INSERT INTO academy_requests (customer_id, program_id, preferred_at, skill_level, lesson_format, participant_count, notes) VALUES (?, ?, ?, ?, ?, ?, ?)", [req.customerId, program.id, `${data.date} ${data.time}:00`, data.skillLevel || null, data.lessonFormat || null, participants, notes]);
      bookingId = booking.insertId;
      foreignKey = "academy_request_id";
    }

    if (data.inventoryItems != null) {
      if (!Array.isArray(data.inventoryItems) || data.inventoryItems.length > 10 || type === "academy") {
        return res.status(400).json({ message: "Invalid inventory add-ons." });
      }
      const seenItems = new Set();
      for (const entry of data.inventoryItems) {
        const itemId = Number(entry?.itemId);
        const qty = Number(entry?.quantity);
        if (!Number.isSafeInteger(itemId) || itemId < 1 || !Number.isInteger(qty) || qty < 1 || qty > 20 || seenItems.has(itemId)) {
          return res.status(400).json({ message: "Invalid inventory item or quantity." });
        }
        seenItems.add(itemId);
        const [[stock]] = await connection.execute(
          `SELECT i.id, COALESCE(SUM(m.quantity_delta), 0) AS balance
           FROM inventory_items i LEFT JOIN inventory_movements m ON m.item_id = i.id
           WHERE i.id = ? GROUP BY i.id`,
          [itemId]
        );
        if (!stock || Number(stock.balance) < qty) {
          return res.status(409).json({ message: "Selected inventory item does not have enough stock." });
        }
        await connection.execute(
          `INSERT INTO booking_inventory_items (item_id, quantity, ${foreignKey}) VALUES (?, ?, ?)`,
          [itemId, qty, bookingId]
        );
      }
    }
    if (data.contact) {
      const { firstName, lastName, email, phone } = data.contact;
      if (!text(firstName, 100) || !text(lastName, 100) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !text(email, 254) || (phone && !text(phone, 30))) {
        return res.status(400).json({ message: "Invalid contact details." });
      }
      await connection.execute(`INSERT INTO booking_contacts (${foreignKey}, first_name, last_name, email, phone) VALUES (?, ?, ?, ?, ?)`, [bookingId, firstName.trim(), lastName.trim(), email.trim(), phone?.trim() || null]);
    }
    await connection.execute(`INSERT INTO booking_status_events (${foreignKey}, new_status, actor_id, reason) VALUES (?, 'requested', ?, ?)`, [bookingId, req.adminBooking?.staffId || req.customerId, req.adminBooking ? "Nhân viên tạo đặt chỗ thay khách" : null]);
    if (req.adminBooking) {
      await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'reservation.created_on_behalf', ?, ?, ?)", [req.adminBooking.staffId, type, String(bookingId), JSON.stringify({ customerId: req.customerId, conversationId: req.adminBooking.conversationId || null, customerConsentConfirmed: true })]);
      await connection.execute("INSERT INTO notifications (recipient_id, title, body) VALUES (?, 'Nhân viên đã tạo yêu cầu đặt chỗ', ?)", [req.customerId, `Nhân viên resort đã tạo yêu cầu ${type === "stay" ? "lưu trú" : "Golf"} #${bookingId} theo thông tin của bạn. Vui lòng xem lại trong Đặt chỗ của tôi; yêu cầu đang chờ xác nhận.`]);
    }
    if (academyChoice) {
      await assignInstructor(connection, academyChoice, req.customerId, bookingId);
      bookingStatus = "confirmed";
    }
    const serviceLabels = {
      stay: ["Lưu trú", "Stay"],
      golf: ["Golf", "Golf"],
      wellness: ["Spa", "Spa"],
      dining: ["Ẩm thực", "Dining"],
      leisure: ["Trải nghiệm", "Experience"],
      academy: ["Học viện Golf", "Golf Academy"],
    }[type] || [type, type];
    const viStatus = bookingStatus === "confirmed" ? "đã tự động xác nhận" : "đang chờ lễ tân xác nhận";
    await notifyActiveStaff(
      connection,
      "Yêu cầu đặt dịch vụ mới / New Reservation Request",
      `${req.adminBooking ? "Nhân viên tạo thay khách" : "Quý khách vừa gửi yêu cầu"} đặt dịch vụ ${serviceLabels[0]} (mã #${bookingId}) — ${viStatus}. / A new ${serviceLabels[1]} reservation (#${bookingId}) is ${bookingStatus === "confirmed" ? "confirmed" : "pending confirmation"}.`
    );
    await connection.commit();
    res.status(201).json({ type, id: bookingId, status: bookingStatus, ...(academyChoice ? { instructor: academyChoice.name } : {}) });
  } catch (error) {
    console.error("Reservation error:", error.message);
    res.status(500).json({ message: "Reservation request could not be saved." });
  } finally {
    try { await connection.rollback(); } finally { connection.release(); }
  }
}

router.post("/", createReservationRequest);

router.get("/", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT 'stay' AS type, b.id, rt.name AS service, rt.name_vi AS service_vi,
         GROUP_CONCAT(DISTINCT preferred.room_number ORDER BY preferred.room_number) AS preferred_room_code,
         DATE_FORMAT(b.arrival_date, '%Y-%m-%d') AS preferred_date,
         DATE_FORMAT(b.departure_date, '%Y-%m-%d') AS departure_date, b.status, b.created_at
       FROM stay_bookings b JOIN stay_booking_rooms br ON br.booking_id = b.id JOIN room_types rt ON rt.id = br.room_type_id
       LEFT JOIN rooms preferred ON preferred.id = br.preferred_room_id
       WHERE b.customer_id = ? GROUP BY b.id, rt.name, rt.name_vi
       UNION ALL
       SELECT 'golf', b.id, c.name, c.name_vi, NULL, DATE_FORMAT(b.preferred_date, '%Y-%m-%d'), NULL, b.status, b.created_at
       FROM golf_bookings b JOIN golf_courses c ON c.id = b.course_id WHERE b.customer_id = ?
       UNION ALL
       SELECT 'wellness', b.id, s.name, s.name_vi, NULL, DATE_FORMAT(b.preferred_at, '%Y-%m-%d'), NULL, b.status, b.created_at
       FROM wellness_bookings b JOIN wellness_services s ON s.id = b.service_id WHERE b.customer_id = ?
       UNION ALL
       SELECT 'dining', b.id, a.name, a.name_vi, NULL, DATE_FORMAT(b.preferred_at, '%Y-%m-%d'), NULL, b.status, b.created_at
       FROM dining_bookings b JOIN dining_areas a ON a.id = b.area_id WHERE b.customer_id = ?
       UNION ALL
       SELECT 'leisure', b.id, e.name, e.name_vi, NULL, DATE_FORMAT(b.preferred_at, '%Y-%m-%d'), NULL, b.status, b.created_at
       FROM leisure_bookings b JOIN leisure_experiences e ON e.id = b.experience_id WHERE b.customer_id = ?
       UNION ALL
       SELECT 'academy', b.id, p.name, p.name_vi, NULL, DATE_FORMAT(b.preferred_at, '%Y-%m-%d'), NULL, b.status, b.created_at
       FROM academy_requests b JOIN academy_programs p ON p.id = b.program_id WHERE b.customer_id = ?
       ORDER BY created_at DESC`,
      Array(6).fill(req.customerId)
    );
    const academyIds = rows.filter((row) => row.type === "academy").map((row) => row.id);
    const golfIds = rows.filter((row) => row.type === "golf").map((row) => row.id);
    if (golfIds.length) {
      const [phases] = await db.execute(`SELECT b.id, ${golfPhaseSql} AS golfPhase
        FROM golf_bookings b WHERE b.customer_id = ? AND b.id IN (${golfIds.map(() => "?").join(",")})`,
      [req.customerId, ...golfIds]);
      const phaseById = new Map(phases.map((entry) => [Number(entry.id), entry.golfPhase]));
      for (const row of rows) if (row.type === "golf") row.golfPhase = phaseById.get(Number(row.id));
      const [rounds] = await db.execute(`SELECT b.id, b.player_count AS playerCount,
        TIME_FORMAT(b.preferred_time, '%H:%i') AS preferredTime,
        DATE_FORMAT(t.starts_at, '%H:%i') AS confirmedTime,
        DATE_FORMAT(b.scheduled_end_at, '%Y-%m-%d %H:%i') AS scheduledEndAt,
        staff.display_name AS assignedStaff,
        GROUP_CONCAT(COALESCE(ga.name_vi, ga.name) ORDER BY ga.name SEPARATOR ', ') AS addOns
        FROM golf_bookings b LEFT JOIN tee_times t ON t.id = b.tee_time_id
        LEFT JOIN accounts staff ON staff.id = b.assigned_staff_id
        LEFT JOIN golf_booking_addons gba ON gba.booking_id = b.id
        LEFT JOIN golf_addons ga ON ga.id = gba.addon_id
        WHERE b.customer_id = ? AND b.id IN (${golfIds.map(() => "?").join(",")})
        GROUP BY b.id, b.player_count, b.preferred_time, t.starts_at, b.scheduled_end_at, staff.display_name`,
      [req.customerId, ...golfIds]);
      const roundById = new Map(rounds.map((round) => [Number(round.id), round]));
      for (const row of rows) if (row.type === "golf") Object.assign(row, roundById.get(Number(row.id)) || {});
      const [supplies] = await db.execute(`SELECT bii.golf_booking_id AS bookingId,
        GROUP_CONCAT(CONCAT(i.name, ' ×', bii.quantity) ORDER BY i.name SEPARATOR ', ') AS supplies
        FROM booking_inventory_items bii JOIN inventory_items i ON i.id = bii.item_id
        WHERE bii.golf_booking_id IN (${golfIds.map(() => "?").join(",")})
        GROUP BY bii.golf_booking_id`, golfIds);
      const suppliesById = new Map(supplies.map((entry) => [Number(entry.bookingId), entry.supplies]));
      for (const row of rows) if (row.type === "golf") row.supplies = suppliesById.get(Number(row.id)) || null;
    }
    if (academyIds.length) {
      const [lessons] = await db.execute(`SELECT b.id,
        ${academyPhaseSql} AS academyPhase,
        DATE_FORMAT(b.preferred_at, '%H:%i') AS lessonTime,
        DATE_FORMAT(b.scheduled_end_at, '%H:%i') AS lessonEndTime,
        a.display_name AS instructor FROM academy_requests b
        LEFT JOIN accounts a ON a.id = b.instructor_id
        WHERE b.customer_id = ? AND b.id IN (${academyIds.map(() => "?").join(",")})`,
      [req.customerId, ...academyIds]);
      const lessonById = new Map(lessons.map((lesson) => [Number(lesson.id), lesson]));
      for (const row of rows) if (row.type === "academy") Object.assign(row, lessonById.get(Number(row.id)) || {});
    }
    const eventColumns = { stay: "stay_booking_id", golf: "golf_booking_id", wellness: "wellness_booking_id", dining: "dining_booking_id", leisure: "leisure_booking_id", academy: "academy_request_id" };
    const cancelled = rows.filter((row) => row.status === "cancelled");
    if (!cancelled.length) return res.json(rows);
    const groups = Object.entries(eventColumns).map(([type, column]) => ({ type, column, ids: [...new Set(cancelled.filter((row) => row.type === type).map((row) => row.id))] })).filter((group) => group.ids.length);
    const [events] = await db.execute(`SELECT ${Object.values(eventColumns).join(", ")}, reason FROM booking_status_events
      WHERE new_status = 'cancelled' AND (${groups.map((group) => `${group.column} IN (${group.ids.map(() => "?").join(",")})`).join(" OR ")}) ORDER BY id DESC`, groups.flatMap((group) => group.ids));
    const reasons = new Map();
    for (const event of events) for (const group of groups) {
      if (event[group.column] && !reasons.has(`${group.type}-${event[group.column]}`)) reasons.set(`${group.type}-${event[group.column]}`, event.reason);
    }
    res.json(rows.map((row) => row.status === "cancelled" ? { ...row, status_reason: reasons.get(`${row.type}-${row.id}`) || null } : row));
  } catch (error) {
    console.error("Reservation history error:", error.message);
    res.status(500).json({ message: "Reservation history unavailable." });
  }
});

export default router;
