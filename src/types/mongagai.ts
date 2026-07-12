export interface Source {
    url: string;
    tier?: string;
    confidence?: number;
    label?: string;
}

export interface RedFlag {
    name: string;
    level: string;
    message: string;
}

export interface MedicalMetadata {
    interaction_mode?: string;
    question_type?: string;
    is_diagnostic?: boolean;
    source_confidence?: number;
    red_flags?: RedFlag[];
    warnings?: string[];
}

export interface Message {
    role: 'user' | 'assistant';
    content: string;
    sources?: Source[];
    metadata?: MedicalMetadata;
    latency_s?: number;
    createdAt?: string;
}

export interface ChatHistoryMessage {
    role: 'user' | 'assistant';
    content: string;
}

export interface HealthStatus {
    status: string;
    chat_model_id: string;
    embed_model_id: string;
    qdrant_collection: string;
}

export interface IngestStats {
    collection: string;
    points_count: number;
    vectors_count: number;
}

export interface UploadedDocument {
    documentId: string;
    filename: string;
    chunksCount: number;
}
