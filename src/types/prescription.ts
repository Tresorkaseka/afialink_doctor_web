// Types pour les ordonnances médicales

export interface Prescription {
    id: string;
    doctor_id: string;
    patient_id: string;
    appointment_id?: string;
    prescription_date: string;
    diagnosis?: string;
    notes?: string;
    signature_url?: string;
    pdf_url?: string;
    created_at?: string;
    items?: PrescriptionItem[];
    // Joined fields
    patient?: {
        full_name: string;
        avatar_url: string | null;
    };
    doctor?: {
        full_name: string;
        specialty?: string;
    };
}

export interface PrescriptionItem {
    id?: string;
    prescription_id?: string;
    medication_name: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
}

export interface DoctorSignature {
    id: string;
    doctor_id: string;
    signature_data_url: string;
    created_at?: string;
    updated_at?: string;
}

// Form data pour création
export interface PrescriptionFormData {
    patient_id: string;
    appointment_id?: string;
    diagnosis: string;
    notes?: string;
    items: Omit<PrescriptionItem, 'id' | 'prescription_id'>[];
    signature_data_url: string;
}
