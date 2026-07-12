// Types adaptés depuis afialink_mobile/src/types/

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type AppointmentType = 'video' | 'audio' | 'chat' | 'in_person';

export interface Appointment {
    id: string;
    patient_id: string;
    doctor_id: string;
    scheduled_at: string; // ISO timestamp
    status: AppointmentStatus;
    type: AppointmentType;
    video_room_id?: string;
    notes?: string;
    created_at?: string;

    // Joined patient info
    patient?: {
        full_name: string;
        avatar_url: string | null;
    };
}

export type MessageType = 'text' | 'file' | 'system' | 'image';

export interface Message {
    id: string;
    sender_id: string;
    receiver_id: string;
    content: string;
    type: MessageType;
    file_path?: string;
    is_read: boolean;
    created_at: string;
}

export interface Conversation {
    patient_id: string;
    patient_name: string;
    patient_avatar: string | null;
    last_message: string;
    last_message_time: string;
    unread_count: number;
}

export interface DoctorProfile {
    id: string;
    full_name: string;
    email?: string;
    avatar_url: string | null;
    specialty?: string;
    bio?: string;
    city?: string;
    province?: string;
    consultation_fee?: number;
    is_verified?: boolean;
}
