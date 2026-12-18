import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";
import bcrypt from "bcrypt";
import dotenv from "dotenv";

dotenv.config();

test("AI conversations isolate guests and customers, and Admin can review handoffs", async () => {
  const database = `francit_ai_test_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
  const options = { host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USER, password: process.env.DB_PASSWORD, multipleStatements: true };
  const admin = await mysql.createConnection(options);
  let connection;
  let server;
  let pool;
  try {
    await admin.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    connection = await mysql.createConnection({ ...options, database });
    const schema = readFileSync("../docs/database-design/database.sql", "utf8");
    await connection.query(schema.slice(schema.indexOf("CREATE TABLE accounts")));
    process.env.DB_NAME = database;
    process.env.NODE_ENV = "test";
    process.env.GEMINI_API_KEY = "";
    const { default: app } = await import("../server.js");
    ({ default: pool } = await import("../config/db.js"));
    const { executeAiBusinessTool } = await import("../aiBusinessTools.js");
    server = app.listen(0);
    const base = `http://127.0.0.1:${server.address().port}`;
    const post = (path, body, cookie) => fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) });
    const patch = (path, body, cookie) => fetch(`${base}${path}`, { method: "PATCH", headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) });

    const guest = await post("/api/ai/message", { content: "Xin chào", language: "vi" });
    assert.equal(guest.status, 201);
    const guestCookie = guest.headers.get("set-cookie").split(";")[0];
    const first = await guest.json();
    assert.equal(first.conversation.status, "needs_staff");
    assert.equal(first.messages[1].sender, "assistant");
    const sameGuest = await fetch(`${base}/api/ai/conversation`, { headers: { Cookie: guestCookie } }).then((response) => response.json());
    assert.equal(sameGuest.conversation.id, first.conversation.id);
    assert.equal(sameGuest.messages.length, 2);
    const otherGuest = await post("/api/ai/message", { content: "Not mine", conversationId: first.conversation.id });
    assert.equal(otherGuest.status, 404);

    const registration = async (name, email) => {
      const response = await post("/api/customer/register", { name, email, password: "valid-password-123" });
      assert.equal(response.status, 201);
      return response.headers.get("set-cookie").split(";")[0];
    };
    const customerOne = await registration("Guest One", "one@example.com");
    const customerTwo = await registration("Guest Two", "two@example.com");
    const [[oneAccount]] = await connection.execute("SELECT id FROM accounts WHERE email = 'one@example.com'");
    const [[twoAccount]] = await connection.execute("SELECT id FROM accounts WHERE email = 'two@example.com'");
    const [type] = await connection.execute("INSERT INTO room_types (code, name) VALUES ('FAIRWAY', 'Fairway Room')");
    const [room] = await connection.execute("INSERT INTO rooms (room_type_id, room_number) VALUES (?, 'FWR-01')", [type.insertId]);
    const [stay] = await connection.execute("INSERT INTO stay_bookings (customer_id, arrival_date, departure_date, status) VALUES (?, '2099-01-10', '2099-01-12', 'confirmed')", [oneAccount.id]);
    await connection.execute("INSERT INTO stay_booking_rooms (booking_id, room_type_id, room_id, guests) VALUES (?, ?, ?, 2)", [stay.insertId, type.insertId, room.insertId]);
    const blocked = await executeAiBusinessTool("check_room_availability", { roomTypeCode: "FAIRWAY", arrival: "2099-01-10", departure: "2099-01-12" }, null);
    assert.equal(blocked.availableCount, 0);
    const free = await executeAiBusinessTool("check_room_availability", { roomTypeCode: "FAIRWAY", arrival: "2099-01-12", departure: "2099-01-13" }, null);
    assert.deepEqual(free.roomCodes, ["FWR-01"]);
    assert.match((await executeAiBusinessTool("check_room_availability", { roomTypeCode: "FAIRWAY", arrival: "2099-02-30", departure: "2099-03-02" }, null)).error, /valid/);
    assert.match((await executeAiBusinessTool("get_my_reservations", {}, null)).error, /Sign in/);
    assert.equal((await executeAiBusinessTool("get_my_reservations", {}, oneAccount.id)).reservations[0].id, stay.insertId);
    assert.equal((await executeAiBusinessTool("get_my_reservations", {}, twoAccount.id)).reservations.length, 0);
    await connection.execute("INSERT INTO golf_courses (id, name, holes) VALUES ('lakeside', 'Lakeside', 18)");
    await connection.execute("INSERT INTO tee_times (course_id, starts_at, capacity) VALUES ('lakeside', '2099-01-10 08:00:00', 4)");
    const teeTimes = await executeAiBusinessTool("check_golf_tee_times", { courseId: "lakeside", date: "2099-01-10", players: 2 }, null);
    assert.equal(teeTimes.teeTimes[0].remaining, 4);
    assert.match((await executeAiBusinessTool("delete_reservation", { id: stay.insertId }, oneAccount.id)).error, /not available/);
    const realFetch = globalThis.fetch;
    const modelCalls = [];
    process.env.GEMINI_API_KEY = "test-key-only";
    globalThis.fetch = async (url, options) => {
      if (!String(url).startsWith("https://generativelanguage.googleapis.com/")) return realFetch(url, options);
      const request = JSON.parse(options.body);
      modelCalls.push(request);
      const generalQuestion = request.contents.at(-1)?.parts?.[0]?.text?.includes("Vì sao trời mưa?");
      const content = generalQuestion
        ? { role: "model", parts: [{ text: "Mưa hình thành khi hơi nước ngưng tụ thành giọt nước." }] }
        : modelCalls.length === 1
        ? { role: "model", parts: [{ functionCall: { name: "check_room_availability", args: { roomTypeCode: "FAIRWAY", arrival: "2099-01-10", departure: "2099-01-12" } } }] }
        : { role: "model", parts: [{ text: "Phòng Fairway đã kín trong khoảng ngày bạn chọn." }] };
      return new Response(JSON.stringify({ candidates: [{ content }] }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    try {
      const assisted = await post("/api/ai/message", { content: "Kiểm tra phòng Fairway từ 2099-01-10 đến 2099-01-12" }, customerOne);
      assert.equal(assisted.status, 201);
      assert.match((await assisted.json()).messages[1].content, /đã kín/);
      assert.equal(modelCalls.length, 2);
      assert.equal(modelCalls[1].contents.at(-1).parts[0].functionResponse.response.availableCount, 0);
      assert.equal(modelCalls[1].tools, undefined);
      const general = await post("/api/ai/message", { content: "Vì sao trời mưa?", language: "vi" }, customerTwo);
      assert.equal(general.status, 201);
      assert.match((await general.json()).messages.at(-1).content, /Mưa hình thành/);
      assert.match(modelCalls[2].systemInstruction.parts[0].text, /ANY topic/);
      assert.match(modelCalls[2].contents.at(-1).parts[0].text, /"resortLocalNow":"\d{4}-\d{2}-\d{2} \d{2}:\d{2}"/);
      const today = await post("/api/ai/message", { content: "hôm nay là ngày mấy vậy?", language: "vi" }, customerTwo);
      assert.equal(today.status, 201);
      const todayAnswer = (await today.json()).messages.at(-1).content;
      const expectedDate = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Bangkok", dateStyle: "full" }).format(new Date());
      assert.equal(todayAnswer, `Hôm nay là ${expectedDate}.`);
      assert.equal(modelCalls.length, 3);
    } finally {
      globalThis.fetch = realFetch;
      process.env.GEMINI_API_KEY = "";
    }
    const one = await post("/api/ai/message", { content: "Phòng nào còn?" }, customerOne);
    assert.equal(one.status, 201);
    const oneId = (await one.json()).conversation.id;
    assert.equal((await post("/api/ai/message", { content: "Steal", conversationId: oneId }, customerTwo)).status, 404);

    const hash = await bcrypt.hash("admin-password-123", 10);
    const [account] = await connection.execute("INSERT INTO accounts (email, password_hash, display_name) VALUES ('admin@example.com', ?, 'Test Admin')", [hash]);
    await connection.execute("INSERT INTO staff_profiles (account_id) VALUES (?)", [account.insertId]);
    await connection.query("INSERT INTO roles (code, name) VALUES ('admin','Administrator')");
    await connection.execute("INSERT INTO account_roles (account_id, role_id) VALUES (?, 1)", [account.insertId]);
    const login = await post("/api/admin/login", { email: "admin@example.com", password: "admin-password-123" });
    assert.equal(login.status, 200);
    const adminCookie = login.headers.get("set-cookie").split(";")[0];
    assert.equal((await post("/api/admin/pin/setup", { pin: "482916" }, adminCookie)).status, 200);
    const bookingQuestion = await post("/api/ai/message", { conversationId: first.conversation.id, content: "Tôi muốn đặt phòng cho cuối tuần" }, guestCookie);
    assert.equal(bookingQuestion.status, 201);
    assert.equal((await bookingQuestion.json()).contactRequired, true);
    const noPhone = await post("/api/ai/guest-contact", { conversationId: first.conversation.id, name: "Nguyễn Văn Minh", consent: true }, guestCookie);
    assert.equal(noPhone.status, 400);
    const noConsent = await post("/api/ai/guest-contact", { conversationId: first.conversation.id, name: "Nguyễn Văn Minh", phone: "+84901234567" }, guestCookie);
    assert.equal(noConsent.status, 400);
    assert.equal((await post("/api/ai/guest-contact", { conversationId: first.conversation.id, name: "Nguyễn Văn Minh", phone: "+84901234567", consent: true }, customerOne)).status, 409);
    const contact = await post("/api/ai/guest-contact", { conversationId: first.conversation.id, name: "Nguyễn Văn Minh", phone: "+84901234567", consent: true }, guestCookie);
    assert.equal(contact.status, 201);
    assert.equal((await contact.json()).contactCaptured, true);
    const capturedConversation = await fetch(`${base}/api/ai/conversation`, { headers: { Cookie: guestCookie } }).then((response) => response.json());
    assert.equal(capturedConversation.contactRequired, false);
    assert.equal(capturedConversation.contactCaptured, true);
    assert.equal(capturedConversation.messages.some((message) => message.content.includes("+84901234567")), false);
    const adminGuestDetail = await fetch(`${base}/api/admin/ai/conversations/${first.conversation.id}`, { headers: { Cookie: adminCookie } }).then((response) => response.json());
    assert.equal(adminGuestDetail.conversation.guestName, "Nguyễn Văn Minh");
    assert.equal(adminGuestDetail.conversation.guestPhone, "+84901234567");
    assert.equal(adminGuestDetail.conversation.guestService, "stay");
    assert.equal((await post("/api/ai/guest-contact", { conversationId: first.conversation.id, name: "Other Guest", phone: "+84909999999", consent: true })).status, 404);
    const [[{ bookingCount }]] = await connection.execute("SELECT COUNT(*) AS bookingCount FROM stay_bookings");
    assert.equal(bookingCount, 1);
    const list = await fetch(`${base}/api/admin/ai/conversations`, { headers: { Cookie: adminCookie } });
    assert.equal(list.status, 200);
    const chats = await list.json();
    assert.equal(chats.length, 5);
    assert.equal(chats.find((chat) => chat.id === first.conversation.id).guestPhone, "+84901234567");
    assert.equal((await fetch(`${base}/api/admin/ai/conversations`, { headers: { Cookie: customerOne } })).status, 401);
    const actualFetch = globalThis.fetch;
    const modelCallsAfterHandoff = [];
    process.env.GEMINI_API_KEY = "test-key-only";
    globalThis.fetch = async (url, options) => {
      if (!String(url).startsWith("https://generativelanguage.googleapis.com/")) return actualFetch(url, options);
      modelCallsAfterHandoff.push(JSON.parse(options.body));
      return new Response(JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: "Fini vẫn luôn trả lời." }] } }] }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    try {
      const duringHandoff = await post("/api/ai/message", { conversationId: first.conversation.id, content: "Fini có nghe không?" }, guestCookie);
      assert.equal(duringHandoff.status, 201);
      const firstAiAnswer = await duringHandoff.json();
      assert.equal(firstAiAnswer.conversation.status, "needs_staff");
      assert.equal(firstAiAnswer.messages.at(-1).content, "Fini vẫn luôn trả lời.");
      const reply = await post(`/api/admin/ai/conversations/${first.conversation.id}/reply`, { content: "Nhân viên đã tiếp nhận." }, adminCookie);
      assert.equal(reply.status, 201);
      assert.equal((await reply.json()).status, "open");
      const afterReply = await fetch(`${base}/api/ai/conversation`, { headers: { Cookie: guestCookie } }).then((response) => response.json());
      assert.equal(afterReply.messages.at(-1).sender, "admin");
      assert.equal(afterReply.conversation.status, "open");
      const followup = await post("/api/ai/message", { conversationId: first.conversation.id, content: "Tôi hỏi tiếp nhé?" }, guestCookie);
      assert.equal(followup.status, 201);
      assert.equal((await followup.json()).messages.at(-1).content, "Fini vẫn luôn trả lời.");
      assert.ok(modelCallsAfterHandoff[1].contents.some((turn) => turn.parts?.[0]?.text?.includes("Resort staff reply: Nhân viên đã tiếp nhận.")));
      assert.equal((await post("/api/ai/handoff", { conversationId: first.conversation.id }, guestCookie)).status, 200);
      const whileWaitingForStaff = await post("/api/ai/message", { conversationId: first.conversation.id, content: "Fini ơi, trả lời tiếp" }, guestCookie);
      assert.equal((await whileWaitingForStaff.json()).messages.at(-1).sender, "assistant");
    } finally {
      globalThis.fetch = actualFetch;
      process.env.GEMINI_API_KEY = "";
    }

    const note = await post("/api/admin/ai/knowledge", { title: "Giờ nhận phòng", body: "Resort sẽ xác nhận giờ cụ thể.", language: "vi" }, adminCookie);
    assert.equal(note.status, 201);
    const noteId = (await note.json()).id;
    assert.equal((await patch(`/api/admin/ai/knowledge/${noteId}/status`, { status: "approved" }, adminCookie)).status, 400);
    const sourced = await post("/api/admin/ai/knowledge", { title: "Hướng dẫn chung", body: "Liên hệ lễ tân để biết thêm.", sourceLabel: "Quy trình lễ tân đã duyệt", language: "vi" }, adminCookie);
    const sourcedId = (await sourced.json()).id;
    assert.equal((await patch(`/api/admin/ai/knowledge/${sourcedId}/status`, { status: "approved" }, adminCookie)).status, 200);
  } finally {
    if (server) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
    if (connection) await connection.end();
    if (pool) await pool.end();
    await admin.query(`DROP DATABASE IF EXISTS \`${database}\``);
    await admin.end();
  }
});
