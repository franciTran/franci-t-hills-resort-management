import db from "./config/db.js";
import { wellnessTreatments, treatmentTranslations, descriptionTranslations } from "../src/data/wellnessData.js";

const rooms = [
  ["deluxe-room", "Deluxe Room", "Room", "Main Estate", 2, 48, "/images/duplex-room.jpg", "A serene retreat with warm natural finishes and expansive views across the resort landscape."],
  ["fairway-room", "Fairway Room", "Room", "Fairway", 2, 42, "/images/Fairway Roomz.jpg", "An elegant room overlooking the fairways, designed for an easy and restorative stay."],
  ["garden-terrace-room", "Garden Terrace Room", "Room", "Garden Terrace", 2, 54, "/images/GardenTerraceRoom.jpg", "A calm ground-floor retreat with a private terrace opening onto the resort gardens."],
  ["hillside-suite", "Hillside Suite", "Suite", "Hillside", 3, 76, "/images/HillsideSuite.jpg", "Generous living space and quiet hillside surroundings for longer stays and unhurried escapes."],
  ["ocean-view-suite", "Ocean View Suite", "Suite", "Coastal Edge", 3, 88, "/images/OceanViewSuite.jpg", "An elevated suite with generous interiors and wide views towards the coastline."],
  ["estate-suite", "Estate Suite", "Suite", "Estate Wing", 4, 110, "/images/EstateSuite1.jpg", "A spacious suite with distinct living areas, crafted for private resort living."],
  ["estate-villa", "Estate Villa", "Villa", "Private Estate", 6, 180, "/images/EstateVilla.jpg", "A private residence with abundant space for families and longer resort escapes."],
  ["grand-fairway-suite", "Grand Fairway Suite", "Suite", "Fairway", 4, 96, "/images/GrandFairwaySuite.jpg", "A spacious fairway-facing suite with a separate lounge for relaxed resort living."],
  ["family-garden-villa", "Family Garden Villa", "Residence", "Garden Estate", 5, 140, "/images/suite.png", "A generous garden residence designed for families travelling together in comfort."],
];

const diningAreas = [
  ["Garden Terrace", "Sân hiên vườn", "Open-air dining", "Ẩm thực ngoài trời", "Enjoy an elegant dining experience surrounded by the resort's garden landscape.", "Tận hưởng trải nghiệm ẩm thực tinh tế giữa khung cảnh khu vườn của khu nghỉ dưỡng.", "deck"],
  ["Main Dining Room", "Nhà hàng chính", "Indoor dining", "Ẩm thực trong nhà", "A welcoming indoor dining space for relaxed meals and special occasions.", "Không gian ẩm thực trong nhà ấm cúng, phù hợp cho những bữa ăn thư giãn và dịp đặc biệt.", "restaurant"],
  ["Private Dining", "Phòng ăn riêng", "Exclusive occasions", "Không gian riêng tư", "A private setting for intimate celebrations and exclusive dining experiences.", "Không gian riêng tư dành cho những buổi kỷ niệm thân mật và trải nghiệm ẩm thực đặc biệt.", "meeting_room"],
];

const experiences = [
  ["sunset-sailing", "Sunset Sailing", "Coastal Escape", "A shared 90-minute coastal sailing that departs and returns on its published daily schedule.", 90, "/images/wellness-sailing.png"],
  ["whiskey-fireside-tasting", "Whiskey & Fireside Tasting", "Leisure", "A curated tasting of exceptional single malts by the fire.", null, "/images/wellness-whiskey.png"],
];

const academy = [
  ["swing", "Full Swing", "Kỹ thuật Swing", "Build a repeatable motion from setup to ball striking.", "Hoàn thiện chuyển động ổn định từ tư thế đến điểm tiếp xúc bóng."],
  ["short-game", "Short Game", "Short Game", "Develop confidence with chipping, pitching and bunker play.", "Tăng sự tự tin với chip, pitch và kỹ thuật bunker."],
  ["putting", "Putting", "Putting", "Refine pace, alignment and your putting routine.", "Cải thiện cảm giác lực, căn chỉnh và thói quen putting."],
  ["strategy", "Course Strategy", "Chiến thuật sân", "Make clearer decisions for every hole on the course.", "Ra quyết định rõ ràng hơn trên từng hố sân."],
];

const connection = await db.getConnection();
try {
  const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills") throw new Error("Wrong database");
  await connection.beginTransaction();
  for (const table of ["room_types", "wellness_services", "dining_areas", "leisure_experiences", "academy_programs"]) {
    const [[{ count }]] = await connection.query(`SELECT COUNT(*) AS count FROM ${table}`);
    if (count) throw new Error(`${table} already contains data; no changes made`);
  }
  for (const [code, name, category, area, capacity, size, image, description] of rooms) {
    await connection.execute("INSERT INTO room_types (code, name, category, area_name, capacity, size_square_meters, image_url, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [code, name, category, area, capacity, size, image, description]);
  }
  for (const treatment of wellnessTreatments) {
    await connection.execute("INSERT INTO wellness_services (name, name_vi, category, duration_minutes, description, description_vi, icon_key) VALUES (?, ?, ?, ?, ?, ?, ?)", [treatment.name, treatmentTranslations[treatment.name], treatment.category, Number.parseInt(treatment.duration, 10), treatment.description, descriptionTranslations[treatment.description], treatment.icon]);
  }
  for (const area of diningAreas) {
    await connection.execute("INSERT INTO dining_areas (name, name_vi, subtitle, subtitle_vi, description, description_vi, icon_key) VALUES (?, ?, ?, ?, ?, ?, ?)", area);
  }
  for (const experience of experiences) {
    await connection.execute("INSERT INTO leisure_experiences (code, name, category, description, duration_minutes, image_url) VALUES (?, ?, ?, ?, ?, ?)", experience);
  }
  for (const program of academy) {
    await connection.execute("INSERT INTO academy_programs (id, name, name_vi, description, description_vi) VALUES (?, ?, ?, ?, ?)", program);
  }
  await connection.commit();
  console.log(`Seeded ${rooms.length} room types, ${wellnessTreatments.length} wellness services, ${diningAreas.length} dining areas, ${experiences.length} experiences and ${academy.length} academy programs. No prices, inventory or schedules.`);
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  connection.release();
  await db.end();
}
