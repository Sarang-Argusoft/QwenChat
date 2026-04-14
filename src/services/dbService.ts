import * as SQLite from 'expo-sqlite';
import {
  CREATE_CONVERSATIONS_TABLE,
  CREATE_MESSAGES_TABLE,
  CREATE_MODEL_METADATA_TABLE,
  CREATE_MESSAGES_INDEX,
} from '@/db/schema';
import type { Conversation, Message, ModelMetadata, ModelStatus } from '@/types';
import { AVAILABLE_MODELS, type ModelId } from '@/constants/model';

// --- Singleton DB connection ---
let _db: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync('qwenchat.db');
  return _db;
}

// --- Initialization ---
export async function initDb(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    ${CREATE_CONVERSATIONS_TABLE}
    ${CREATE_MESSAGES_TABLE}
    ${CREATE_MODEL_METADATA_TABLE}
    ${CREATE_MESSAGES_INDEX}
  `);
  for (const model of AVAILABLE_MODELS) {
    await db.runAsync(
      `INSERT OR IGNORE INTO model_metadata
        (id, name, filename, local_path, size_bytes, status, download_progress, context_length, updated_at)
       VALUES (?, ?, ?, NULL, ?, 'not_downloaded', 0, ?, ?)`,
      [
        model.id,
        model.name,
        model.filename,
        model.sizeBytes,
        model.contextLength,
        Date.now(),
      ]
    );
  }
}

// ─────────────────────────────────────────────────
// CONVERSATIONS
// ─────────────────────────────────────────────────

export async function createConversation(title: string): Promise<Conversation> {
  const db = await getDb();
  const id = `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)`,
    [id, title, now, now]
  );
  return { id, title, createdAt: now, updatedAt: now };
}

export async function getAllConversations(): Promise<Conversation[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: string; title: string; created_at: number; updated_at: number; last_message: string | null;
  }>(`SELECT * FROM conversations ORDER BY updated_at DESC`);
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    lastMessage: r.last_message ?? undefined,
  }));
}

export async function updateConversation(
  id: string,
  updates: Partial<Pick<Conversation, 'title' | 'lastMessage'>>
): Promise<void> {
  const db = await getDb();
  const sets: string[] = ['updated_at = ?'];
  const values: (string | number)[] = [Date.now()];
  if (updates.title !== undefined) { sets.push('title = ?'); values.push(updates.title); }
  if (updates.lastMessage !== undefined) { sets.push('last_message = ?'); values.push(updates.lastMessage); }
  values.push(id);
  await db.runAsync(`UPDATE conversations SET ${sets.join(', ')} WHERE id = ?`, values);
}

export async function deleteConversation(id: string): Promise<void> {
  const db = await getDb();
  // CASCADE delete handles messages automatically (foreign key ON DELETE CASCADE)
  await db.runAsync(`DELETE FROM conversations WHERE id = ?`, [id]);
}

// ─────────────────────────────────────────────────
// MESSAGES
// ─────────────────────────────────────────────────

export async function saveMessage(message: Omit<Message, 'isStreaming'>): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)`,
    [message.id, message.conversationId, message.role, message.content, message.createdAt]
  );
  // Keep conversation's last_message and updated_at fresh
  await updateConversation(message.conversationId, {
    lastMessage: message.content.slice(0, 80),
  });
}

export async function getMessages(
  conversationId: string,
  limit = 50
): Promise<Message[]> {
  const db = await getDb();
  // Fetch in ascending order for display; limit from most recent
  const rows = await db.getAllAsync<{
    id: string; conversation_id: string; role: string; content: string; created_at: number;
  }>(
    `SELECT * FROM (
       SELECT * FROM messages WHERE conversation_id = ?
       ORDER BY created_at DESC LIMIT ?
     ) ORDER BY created_at ASC`,
    [conversationId, limit]
  );
  return rows.map((r) => ({
    id: r.id,
    conversationId: r.conversation_id,
    role: r.role as Message['role'],
    content: r.content,
    createdAt: r.created_at,
  }));
}

/**
 * Returns the last N messages formatted for LLM context window.
 * Excludes system messages (handled separately).
 */
export async function getRecentMessagesForContext(
  conversationId: string,
  limit = 20
): Promise<Array<{ role: 'user' | 'assistant'; content: string }>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ role: string; content: string }>(
    `SELECT role, content FROM (
       SELECT role, content, created_at FROM messages
       WHERE conversation_id = ? AND role != 'system'
       ORDER BY created_at DESC LIMIT ?
     ) ORDER BY created_at ASC`,
    [conversationId, limit]
  );
  return rows.map((r) => ({
    role: r.role as 'user' | 'assistant',
    content: r.content,
  }));
}

export async function deleteAllMessages(conversationId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(`DELETE FROM messages WHERE conversation_id = ?`, [conversationId]);
}

// ─────────────────────────────────────────────────
// MODEL METADATA
// ─────────────────────────────────────────────────

export async function getModelMetadata(modelId: ModelId): Promise<ModelMetadata | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    id: string; name: string; filename: string; local_path: string | null;
    size_bytes: number; status: string; download_progress: number; context_length: number;
  }>(`SELECT * FROM model_metadata WHERE id = ?`, [modelId]);
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    filename: row.filename,
    localPath: row.local_path,
    sizeBytes: row.size_bytes,
    status: row.status as ModelStatus,
    downloadProgress: row.download_progress,
    contextLength: row.context_length,
  };
}

export async function updateModelMetadata(
  modelId: ModelId,
  updates: Partial<Omit<ModelMetadata, 'id'>>
): Promise<void> {
  const db = await getDb();
  const map: Record<string, string> = {
    localPath: 'local_path',
    sizeBytes: 'size_bytes',
    downloadProgress: 'download_progress',
    contextLength: 'context_length',
  };
  const sets: string[] = ['updated_at = ?'];
  const values: (string | number | null)[] = [Date.now()];

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      sets.push(`${map[key] ?? key} = ?`);
      values.push(value as string | number | null);
    }
  }
  values.push(modelId);
  await db.runAsync(
    `UPDATE model_metadata SET ${sets.join(', ')} WHERE id = ?`,
    values
  );
}

export async function clearLoadedModelStatuses(exceptModelId?: ModelId): Promise<void> {
  const db = await getDb();
  const values: Array<string | number> = [Date.now()];
  let query =
    `UPDATE model_metadata
     SET status = 'downloaded', updated_at = ?
     WHERE status = 'loaded'`;

  if (exceptModelId) {
    query += ` AND id != ?`;
    values.push(exceptModelId);
  }

  await db.runAsync(query, values);
}