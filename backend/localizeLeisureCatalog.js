import db from "./config/db.js";

const translations = [
  ["sunset-sailing", "Du thuyền ngắm hoàng hôn", "Chuyến du thuyền ghép khách 90 phút, rời bến và cập bến theo lịch cố định hằng ngày."],
  ["whiskey-fireside-tasting", "Thưởng thức Whiskey bên lò sưởi", "Buổi thưởng thức whiskey mạch nha đơn cất tuyển chọn bên lò sưởi."],
];

try {
  for (const [code, name, description] of translations) {
    await db.execute(
      `UPDATE leisure_experiences
       SET name_vi = COALESCE(NULLIF(name_vi, ''), ?),
           description_vi = COALESCE(NULLIF(description_vi, ''), ?)
       WHERE code = ?`,
      [name, description, code],
    );
  }
  console.log("Leisure catalog Vietnamese text is available.");
} finally {
  await db.end();
}
