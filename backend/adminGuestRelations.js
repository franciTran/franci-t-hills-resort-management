import { Router } from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nodemailer from "nodemailer";
import db from "./config/db.js";
import { requireAdmin } from "./adminAuth.js";

const router = Router();
router.use(requireAdmin);

const validId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;
const logoPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "./assets/email-logo.png");
const escapeHtml = (value) => String(value || "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");

let repliesTableReady = null;
function ensureInquiryRepliesTable() {
  if (!repliesTableReady) {
    repliesTableReady = db.execute(`
      CREATE TABLE IF NOT EXISTS inquiry_replies (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        inquiry_id BIGINT UNSIGNED NOT NULL,
        author_account_id BIGINT UNSIGNED NOT NULL,
        body TEXT NOT NULL,
        email_sent TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_inquiry_replies_inquiry_id (inquiry_id)
      )
    `).catch((error) => {
      repliesTableReady = null;
      throw error;
    });
  }
  return repliesTableReady;
}

const smtpConfigured = () => process.env.NODE_ENV === "test" || Boolean(
  process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER
  && process.env.SMTP_PASSWORD && process.env.SMTP_FROM
);

async function sendInquiryReplyEmail({ to, guestName, inquiryType, originalMessage, replyBody }) {
  const transport = process.env.NODE_ENV === "test"
    ? nodemailer.createTransport({ streamTransport: true, buffer: true })
    : nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === "true",
      requireTLS: process.env.SMTP_SECURE !== "true",
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    });
  const subject = `FRANCI.T HILLS — Phản hồi yêu cầu ${inquiryType}`;
  const text = [
    `Kính gửi ${guestName},`,
    "",
    "Cảm ơn Quý khách đã liên hệ với FRANCI.T HILLS Golf & Resort.",
    "",
    "Phản hồi từ đội ngũ của chúng tôi:",
    replyBody,
    "",
    "---",
    `Yêu cầu ban đầu của Quý khách (${inquiryType}):`,
    originalMessage,
    "",
    "Trân trọng,",
    "FRANCI.T HILLS Golf & Resort",
  ].join("\n");
  const hasLogo = existsSync(logoPath);
  const html = `
    <!DOCTYPE html>
    <html lang="vi">
      <head>
        <meta charset="utf-8" />
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </head>
      <body style="margin:0;padding:28px 14px;background-color:#EFECE4;font-family:Georgia,'Times New Roman',serif;color:#1B2B21;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:580px;margin:0 auto;background-color:#FBFAF6;border:1px solid #DDD6C7;">
          <tr>
            <td style="padding:32px 30px 24px;text-align:center;border-bottom:1px solid #C9AE7E;">
              ${hasLogo ? '<img src="cid:resort-logo" alt="FRANCI.T HILLS" width="64" height="64" style="display:block;margin:0 auto 14px;width:64px;height:64px;border-radius:50%;" />' : ""}
              <div style="font-size:19px;letter-spacing:0.24em;color:#1B2B21;font-weight:normal;">FRANCI.T HILLS</div>
              <div style="font-size:10px;letter-spacing:0.3em;color:#806637;margin-top:5px;font-family:Arial,sans-serif;">GOLF &amp; RESORT</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 30px 26px;font-family:Arial,sans-serif;font-size:14px;line-height:1.75;color:#1B2B21;">
              <p style="margin:0 0 14px;font-size:15px;">Kính gửi <strong>${escapeHtml(guestName)}</strong>,</p>
              <p style="margin:0 0 22px;color:#555B54;">Cảm ơn Quý khách đã liên hệ với FRANCI.T HILLS Golf &amp; Resort. Đội ngũ Concierge xin gửi phản hồi tới Quý khách:</p>
              <div style="background-color:#F3F0E8;border-left:3px solid #A18456;padding:18px 20px;margin:0 0 26px;">
                <div style="font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#806637;margin-bottom:8px;">Phản hồi từ resort</div>
                <div style="white-space:pre-wrap;color:#1B2B21;font-size:14px;line-height:1.7;">${escapeHtml(replyBody)}</div>
              </div>
              <div style="border-top:1px solid #E6E0D3;padding-top:16px;font-size:12px;color:#777B73;">
                <div style="margin:0 0 6px;text-transform:uppercase;letter-spacing:0.14em;font-size:10px;color:#806637;">Yêu cầu ban đầu (${escapeHtml(inquiryType)})</div>
                <div style="margin:0;white-space:pre-wrap;line-height:1.6;">${escapeHtml(originalMessage)}</div>
              </div>
            </td>
          </tr>
          <tr>
            <td style="border-top:1px solid #E6E0D3;padding:18px 30px;font-family:Arial,sans-serif;font-size:12px;color:#777B73;">
              Trân trọng,<br />
              <strong style="color:#1B2B21;letter-spacing:0.1em;font-size:11px;">FRANCI.T HILLS GOLF &amp; RESORT</strong>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
  await transport.sendMail({
    from: process.env.SMTP_FROM || "FRANCI.T HILLS <test@example.com>",
    to,
    subject,
    text,
    html,
    ...(hasLogo ? { attachments: [{ filename: "email-logo.png", path: logoPath, cid: "resort-logo" }] } : {}),
  });
}

router.get("/inquiries/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid inquiry ID." });
  try {
    await ensureInquiryRepliesTable();
    const [[[row]], [replies]] = await Promise.all([
      db.execute("SELECT id, first_name AS firstName, last_name AS lastName, email, phone, inquiry_type AS inquiryType, DATE_FORMAT(preferred_date, '%Y-%m-%d') AS preferredDate, message, status, created_at AS createdAt FROM inquiries WHERE id = ?", [id]),
      db.execute("SELECT r.id, r.body, r.email_sent AS emailSent, r.created_at AS createdAt, a.display_name AS author FROM inquiry_replies r JOIN accounts a ON a.id = r.author_account_id WHERE r.inquiry_id = ? ORDER BY r.created_at, r.id", [id]),
    ]);
    if (!row) return res.status(404).json({ message: "Inquiry not found." });
    res.json({ ...row, replies });
  } catch (error) { console.error("Inquiry detail error:", error.message); res.status(500).json({ message: "Inquiry unavailable." }); }
});

router.post("/inquiries/:id/replies", async (req, res) => {
  const id = validId(req.params.id);
  const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
  if (!id || !body || body.length > 10000) return res.status(400).json({ message: "Enter a valid reply." });
  let connection;
  let committed = false;
  try {
    await ensureInquiryRepliesTable();
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [[inquiry]] = await connection.execute(
      "SELECT id, first_name AS firstName, last_name AS lastName, email, inquiry_type AS inquiryType, message, status FROM inquiries WHERE id = ? FOR UPDATE",
      [id]
    );
    if (!inquiry) return res.status(404).json({ message: "Inquiry not found." });
    const [result] = await connection.execute(
      "INSERT INTO inquiry_replies (inquiry_id, author_account_id, body) VALUES (?, ?, ?)",
      [id, req.admin.id, body]
    );
    const nextStatus = inquiry.status === "new" ? "contacted" : inquiry.status;
    if (inquiry.status === "new") {
      await connection.execute("UPDATE inquiries SET status = 'contacted' WHERE id = ?", [id]);
    }
    await connection.execute(
      "INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'inquiry.replied', 'inquiries', ?, ?)",
      [req.admin.id, String(id), JSON.stringify({ status: nextStatus })]
    );
    const [[account]] = await connection.execute(
      "SELECT id FROM accounts WHERE email = ? AND status = 'active' LIMIT 1",
      [inquiry.email]
    );
    if (account) {
      await connection.execute(
        "INSERT INTO notifications (recipient_id, title, body) VALUES (?, ?, ?)",
        [account.id, `Phản hồi yêu cầu ${inquiry.inquiryType} / Inquiry reply`, body]
      );
    }
    await connection.commit();
    committed = true;

    let emailSent = false;
    let emailWarning = "";
    if (!smtpConfigured()) {
      emailWarning = "Reply saved, but SMTP is not configured so email was not sent.";
    } else {
      try {
        await sendInquiryReplyEmail({
          to: inquiry.email,
          guestName: `${inquiry.firstName} ${inquiry.lastName}`.trim(),
          inquiryType: inquiry.inquiryType,
          originalMessage: inquiry.message,
          replyBody: body,
        });
        emailSent = true;
        await db.execute("UPDATE inquiry_replies SET email_sent = 1 WHERE id = ?", [result.insertId]);
      } catch (mailError) {
        console.error("Inquiry reply email error:", mailError.message);
        emailWarning = "Reply saved, but email delivery failed.";
      }
    }
    res.status(201).json({ id: result.insertId, status: nextStatus, emailSent, emailWarning });
  } catch (error) {
    console.error("Inquiry reply error:", error.message);
    res.status(500).json({ message: "Could not save reply." });
  } finally {
    if (connection) {
      try { if (!committed) await connection.rollback(); } finally { connection.release(); }
    }
  }
});

router.patch("/inquiries/:id", async (req, res) => {
  const id = validId(req.params.id);
  const status = req.body?.status;
  if (!id || !["new", "contacted", "closed"].includes(status)) return res.status(400).json({ message: "Choose a valid inquiry status." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[current]] = await connection.execute("SELECT status FROM inquiries WHERE id = ? FOR UPDATE", [id]);
    if (!current) return res.status(404).json({ message: "Inquiry not found." });
    if (current.status === status) return res.json({ id, status });
    await connection.execute("UPDATE inquiries SET status = ? WHERE id = ?", [status, id]);
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'inquiry.status_updated', 'inquiries', ?, ?)", [req.admin.id, String(id), JSON.stringify({ from: current.status, to: status })]);
    await connection.commit(); committed = true;
    res.json({ id, status });
  } catch (error) { console.error("Inquiry update error:", error.message); res.status(500).json({ message: "Could not update inquiry." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

router.get("/support/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid ticket ID." });
  try {
    const [[ticketRows], [messages]] = await Promise.all([
      db.execute("SELECT t.id, t.category, t.subject, t.status, t.created_at AS createdAt, a.display_name AS guest, a.email FROM support_tickets t JOIN accounts a ON a.id = t.customer_id WHERE t.id = ?", [id]),
      db.execute("SELECT m.id, m.body, m.created_at AS createdAt, m.author_account_id AS authorId, a.display_name AS author FROM support_messages m JOIN accounts a ON a.id = m.author_account_id WHERE m.ticket_id = ? ORDER BY m.created_at, m.id", [id]),
    ]);
    if (!ticketRows.length) return res.status(404).json({ message: "Ticket not found." });
    res.json({ ...ticketRows[0], messages });
  } catch (error) { console.error("Support detail error:", error.message); res.status(500).json({ message: "Ticket unavailable." }); }
});

router.post("/support/:id/messages", async (req, res) => {
  const id = validId(req.params.id);
  const body = typeof req.body?.body === "string" ? req.body.body.trim() : "";
  if (!id || !body || body.length > 10000) return res.status(400).json({ message: "Enter a valid reply." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[ticket]] = await connection.execute("SELECT status FROM support_tickets WHERE id = ? FOR UPDATE", [id]);
    if (!ticket) return res.status(404).json({ message: "Ticket not found." });
    if (ticket.status === "resolved") return res.status(409).json({ message: "Reopen this ticket before replying." });
    const [result] = await connection.execute("INSERT INTO support_messages (ticket_id, author_account_id, body) VALUES (?, ?, ?)", [id, req.admin.id, body]);
    await connection.execute("UPDATE support_tickets SET assigned_staff_id = ? WHERE id = ?", [req.admin.id, id]);
    await connection.commit(); committed = true;
    res.status(201).json({ id: result.insertId });
  } catch (error) { console.error("Support reply error:", error.message); res.status(500).json({ message: "Could not save reply." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

router.patch("/support/:id", async (req, res) => {
  const id = validId(req.params.id);
  const status = req.body?.status;
  if (!id || !["open", "resolved"].includes(status)) return res.status(400).json({ message: "Choose a valid ticket status." });
  const connection = await db.getConnection();
  let committed = false;
  try {
    await connection.beginTransaction();
    const [[ticket]] = await connection.execute("SELECT status FROM support_tickets WHERE id = ? FOR UPDATE", [id]);
    if (!ticket) return res.status(404).json({ message: "Ticket not found." });
    if (ticket.status === status) return res.json({ id, status });
    await connection.execute("UPDATE support_tickets SET status = ?, assigned_staff_id = ? WHERE id = ?", [status, req.admin.id, id]);
    await connection.execute("INSERT INTO audit_events (actor_id, action, entity_type, entity_id, details) VALUES (?, 'support.status_updated', 'support_tickets', ?, ?)", [req.admin.id, String(id), JSON.stringify({ from: ticket.status, to: status })]);
    await connection.commit(); committed = true;
    res.json({ id, status });
  } catch (error) { console.error("Support status error:", error.message); res.status(500).json({ message: "Could not update ticket." }); }
  finally { try { if (!committed) await connection.rollback(); } finally { connection.release(); } }
});

export default router;
