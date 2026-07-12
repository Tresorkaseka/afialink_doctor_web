export type MessageType = 'text' | 'file' | 'system' | 'image';

export interface Message {
    id: string; // uuid
    sender_id: string; // uuid
    receiver_id: string; // uuid
    content: string;
    type: MessageType;
    file_path?: string;
    is_read: boolean;
    created_at: string; // timestamptz
}

export interface Conversation {
    doctor_id: string; // In web context, this might be patient_id, but keeping structure similar
    doctor_name: string;
    doctor_avatar: string | null;
    last_message: string;
    last_message_time: string;
    unread_count: number;
    is_online?: boolean; // Mock for now
}
