import db from "./config/db.js";
import { GOLF_ADD_ONS, GOLF_COURSES } from "../src/data/golfData.js";

const connection = await db.getConnection();
try {
  const [[{ databaseName }]] = await connection.query("SELECT DATABASE() AS databaseName");
  if (databaseName !== "francit_hills") throw new Error("Wrong database");

  await connection.beginTransaction();
  const [[{ courses }]] = await connection.query("SELECT COUNT(*) AS courses FROM golf_courses");
  const [[{ addons }]] = await connection.query("SELECT COUNT(*) AS addons FROM golf_addons");
  if (courses || addons) throw new Error("Golf catalog already contains data; no changes made");

  for (const course of GOLF_COURSES) {
    await connection.execute(
      `INSERT INTO golf_courses
       (id, name, name_vi, category, holes, par, yardage, description, description_vi, image_url, is_night_golf, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [course.id, course.name, course.nameVI, course.category, course.holes, course.par,
        course.yardage, course.description, course.descriptionVI, course.image,
        course.isNightGolf, course.isActive]
    );
  }
  for (const addon of GOLF_ADD_ONS) {
    await connection.execute(
      "INSERT INTO golf_addons (id, name, name_vi, is_active) VALUES (?, ?, ?, 1)",
      [addon.id, addon.name, addon.nameVI]
    );
  }
  await connection.commit();
  console.log(`Seeded ${GOLF_COURSES.length} golf courses and ${GOLF_ADD_ONS.length} add-ons.`);
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  connection.release();
  await db.end();
}
