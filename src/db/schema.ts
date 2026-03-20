// All SQL CREATE statements in one place.
// Keep this file as the single source of truth for your DB structure.

export const CREATE_CONVERSATIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS conversations (
    id          TEXT PRIMARY KEY NOT NULL,
    title       TEXT NOT NULL DEFAULT 'New Chat',
    created_at  INTEGER NOT NULL,
    updated_at  INTEGER NOT NULL,
    last_message TEXT
  );
`;

export const CREATE_MESSAGES_TABLE = `
  CREATE TABLE IF NOT EXISTS messages (
    id                TEXT PRIMARY KEY NOT NULL,
    conversation_id   TEXT NOT NULL,
    role              TEXT NOT NULL CHECK(role IN ('user','assistant','system')),
    content           TEXT NOT NULL,
    created_at        INTEGER NOT NULL,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
  );
`;

export const CREATE_MODEL_METADATA_TABLE = `
  CREATE TABLE IF NOT EXISTS model_metadata (
    id                TEXT PRIMARY KEY NOT NULL,
    name              TEXT NOT NULL,
    filename          TEXT NOT NULL,
    local_path        TEXT,
    size_bytes        INTEGER NOT NULL DEFAULT 0,
    status            TEXT NOT NULL DEFAULT 'not_downloaded',
    download_progress INTEGER NOT NULL DEFAULT 0,
    context_length    INTEGER NOT NULL DEFAULT 4096,
    updated_at        INTEGER NOT NULL
  );
`;

// Index for fast message fetching by conversation
export const CREATE_MESSAGES_INDEX = `
  CREATE INDEX IF NOT EXISTS idx_messages_conversation_id
  ON messages(conversation_id, created_at DESC);
`;