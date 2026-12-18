import "dotenv/config";
import db from "./config/db.js";

try {
  const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") {
    throw new Error("Refusing to change a database other than francit_hills.");
  }

  const [roomCols] = await db.query("SHOW COLUMNS FROM wellness_rooms");
  const roomColNames = new Set(roomCols.map((c) => c.Field));
  if (!roomColNames.has("service_category")) {
    await db.query("ALTER TABLE wellness_rooms ADD COLUMN service_category VARCHAR(80) NULL");
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS wellness_activities (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      service_id BIGINT UNSIGNED NOT NULL,
      name VARCHAR(150) NOT NULL,
      name_vi VARCHAR(150) NULL,
      description VARCHAR(500) NULL,
      description_vi VARCHAR(500) NULL,
      duration_minutes SMALLINT UNSIGNED NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      INDEX idx_wellness_activities_service (service_id)
    )
  `);

  const [bookingCols] = await db.query("SHOW COLUMNS FROM wellness_bookings");
  const bookingColNames = new Set(bookingCols.map((c) => c.Field));
  if (!bookingColNames.has("activity_id")) {
    await db.query("ALTER TABLE wellness_bookings ADD COLUMN activity_id BIGINT UNSIGNED NULL");
  }

  // Seed default rooms/spaces only if wellness_rooms is currently empty
  const [[{ roomCount }]] = await db.query("SELECT COUNT(*) AS roomCount FROM wellness_rooms");
  if (Number(roomCount) === 0) {
    const rooms = [
      ["YOGA-DECK-01", "Oceanfront Yoga Pavilion", "Movement"],
      ["YOGA-LAWN-02", "Sunrise Garden Lawn", "Movement"],
      ["SPA-HERB-01", "Herbal Sanctuary Suite", "Massage"],
      ["SPA-LOTUS-02", "Lotus Serenity Suite", "Massage"],
      ["SPA-VIP-03", "Royal Couple Spa Villa", "Ritual"],
      ["FACIAL-01", "Botanical Facial Studio 01", "Facial"],
    ];
    for (const [code, name, category] of rooms) {
      await db.execute(
        "INSERT INTO wellness_rooms (room_code, name, service_category, is_active) VALUES (?, ?, ?, 1)",
        [code, name, category]
      );
    }
  }

  // Seed sub-activities per wellness service if wellness_activities is empty
  const [[{ actCount }]] = await db.query("SELECT COUNT(*) AS actCount FROM wellness_activities");
  if (Number(actCount) === 0) {
    const [services] = await db.query("SELECT id, name, category, duration_minutes FROM wellness_services");
    const byName = {
      "Coastal Yoga": [
        ["Sunrise Vinyasa Flow", "Yoga Bình Minh Trên Sàn Gỗ", "Energizing coastal flow welcoming the morning breeze.", "Bài tập đánh thức năng lượng đón nắng mai bên bờ biển.", 60],
        ["Sunset Restorative Yoga", "Yoga Hoàng Hôn Thư Giãn", "Gentle stretching and deep relaxation as the sun sets.", "Giãn cơ nhẹ nhàng và thư giãn sâu dưới ánh hoàng hôn.", 60],
        ["Ocean Breathwork & Meditation", "Thiền & Điều Hòa Hơi Thở", "Guided pranayama and mindfulness beside the sea.", "Thiền định và luyện thở chánh niệm hướng biển.", 45],
      ],
      "Botanical Facial": [
        ["Organic Detoxifying Facial", "Thanh Lọc Da Thảo Mộc Hữu Cơ", "Purifying botanical mask and lymphatic facial drainage.", "Làm sạch sâu, đắp mặt nạ thảo mộc và dẫn lưu bạch huyết.", 45],
        ["Deep Hydration Glow Ritual", "Cấp Ẩm & Phục Hồi Chuyên Sâu", "Intensive moisture infusion for sun-exposed skin.", "Cấp ẩm tức thì và làm dịu da sau khi vận động ngoài trời.", 60],
      ],
      "Signature Aroma Massage": [
        ["Lemongrass & Ginger Vitality", "Tinh Dầu Sả Chanh & Gừng Ấm", "Warming essential oils to release muscular tension.", "Làm ấm cơ thể và giải tỏa căng cứng cơ bắp.", 60],
        ["Lavender Deep Sleep Therapy", "Tinh Dầu Oải Hương Ngủ Ngon", "Slow rhythmic strokes promoting restful sleep.", "Nhịp ấn chậm rãi giúp thư giãn thần kinh và ngủ sâu.", 60],
        ["Bergamot & Cedarwood Balance", "Tinh Dầu Cam Bergamot & Tuyết Tùng", "Aromatic full-body reset for mind and body.", "Cân bằng tinh thần và phục hồi năng lượng toàn thân.", 75],
      ],
      "Hot Stone Therapy": [
        ["Back, Neck & Shoulder Basalt", "Đá Bazan Chuyên Sâu Lưng – Vai – Gáy", "Targeted heated basalt stones for upper-body relief.", "Tập trung giải phóng áp lực vùng vai, gáy và thắt lưng.", 60],
        ["Full-Body Volcanic Ritual", "Đá Nóng Núi Lửa Toàn Thân", "Complete meridian stone placement and massage.", "Đặt đá nóng dọc huyệt đạo kết hợp massage toàn thân.", 90],
      ],
      "Deep Relaxation Ritual": [
        ["Herbal Bath, Steam & Massage", "Tắm Thảo Dược, Xông Hơi & Massage", "Private botanical soak followed by full-body therapy.", "Ngâm bồn thảo dược riêng tư, xông hơi và massage phục hồi.", 90],
        ["Sound Bowl & Aromatherapy", "Trị Liệu Chuông Xoay & Hương Liệu", "Vibrational Tibetan singing bowl resonance with oil massage.", "Âm thanh chuông xoay Tây Tạng kết hợp trị liệu hương thơm.", 90],
      ],
    };
    for (const svc of services) {
      const entries = byName[svc.name];
      if (!entries) continue;
      for (const [name, nameVI, desc, descVI, dur] of entries) {
        await db.execute(
          "INSERT INTO wellness_activities (service_id, name, name_vi, description, description_vi, duration_minutes, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)",
          [svc.id, name, nameVI, desc, descVI, dur]
        );
      }
    }
  }

  console.log(`Wellness structure ready in ${databaseName}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
