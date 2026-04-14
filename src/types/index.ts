import type { ModelId } from '@/constants/model';

export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
    id: string;
    conversationId: string;
    role: MessageRole;
    content: string;
    createdAt: number; // Unix timestamp ms
    isStreaming?: boolean; // runtime only, not persisted
}

export interface Conversation {
    id: string;
    title: string;
    createdAt: number;
    updatedAt: number;
    lastMessage?: string;
}

export type ModelStatus =
    | 'not_downloaded'
    | 'downloading'
    | 'downloaded'
    | 'loading'
    | 'loaded'
    | 'error';

export interface ModelMetadata {
    id: string;
    name: string;
    filename: string;
    localPath: string | null;
    sizeBytes: number;
    status: ModelStatus;
    downloadProgress: number; // 0–100
    contextLength: number;
}

export interface ActiveModelState {
    activeModelId: ModelId;
    metadata: ModelMetadata;
}