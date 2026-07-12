export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';
export type AppointmentType = 'video' | 'audio' | 'chat' | 'in_person';

export interface Appointment {
    id: string; // uuid
    patient_id: string; // uuid
    doctor_id: string; // uuid
    scheduled_at: string; // timestamptz (ISO string)
    status: AppointmentStatus;
    type: AppointmentType;
    video_room_id?: string;
    notes?: string;
    created_at?: string;

    // Joined fields
    doctor?: {
        full_name: string;
        avatar_url: string | null;
        doctor_details?: {
            speciality: string;
            city: string;
            province: string;
        }
    };
    patient?: {
        full_name: string;
        avatar_url: string | null;
    }
}
