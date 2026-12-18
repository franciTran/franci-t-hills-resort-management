import db from "./config/db.js";

export async function ensureAiConciergeSchema(connection = db) {
  await connection.query(`CREATE TABLE IF NOT EXISTS ai_conversations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT UNSIGNED NULL,
    guest_hash CHAR(64) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'open',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customer_profiles(account_id),
    INDEX ix_ai_conversations_customer (customer_id, updated_at),
    INDEX ix_ai_conversations_guest (guest_hash, updated_at),
    INDEX ix_ai_conversations_status (status, updated_at),
    CHECK ((customer_id IS NULL) <> (guest_hash IS NULL)),
    CHECK (status IN ('open','needs_staff','resolved'))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await connection.query(`CREATE TABLE IF NOT EXISTS ai_messages (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    conversation_id BIGINT UNSIGNED NOT NULL,
    sender VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id),
    INDEX ix_ai_messages_conversation (conversation_id, id),
    CHECK (sender IN ('customer','assistant','admin'))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await connection.query(`CREATE TABLE IF NOT EXISTS ai_guest_contacts (
    conversation_id BIGINT UNSIGNED PRIMARY KEY,
    guest_name VARCHAR(120) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    service_type VARCHAR(20) NOT NULL,
    consented_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id),
    CHECK (service_type IN ('stay','golf','other'))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await connection.query(`CREATE TABLE IF NOT EXISTS ai_knowledge (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    body TEXT NOT NULL,
    source_label VARCHAR(255) NULL,
    language CHAR(2) NOT NULL DEFAULT 'vi',
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX ix_ai_knowledge_status (status, language),
    CHECK (language IN ('vi','en')),
    CHECK (status IN ('draft','approved','archived'))
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}

if (process.argv[1]?.endsWith("migrateAiConcierge.js")) {
  try {
    const [[{ databaseName }]] = await db.query("SELECT DATABASE() AS databaseName");
    if (databaseName !== "francit_hills" && process.env.NODE_ENV !== "test") throw new Error("Refusing to change a database other than francit_hills.");
    await ensureAiConciergeSchema();
    console.log(`AI concierge schema ready in ${databaseName}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}
