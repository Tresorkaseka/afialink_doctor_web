export interface Doctor {
    id: string; // auth.users.id
    name: string; // profiles.full_name
    specialty: string; // doctor_details.speciality
    bio: string; // doctor_details.bio
    consultationFee: number; // doctor_details.consultation_fee
    isVerified: boolean; // doctor_details.is_verified
    avatarUrl: string | null; // profiles.avatar_url
    city?: string; // doctor_details.city
    province?: string; // doctor_details.province
    yearsOfExperience: number; // doctor_details.years_of_experience
    rating: number; // Calculé depuis doctor_reviews
    reviews: number; // Nombre d'avis
    available: string; // Placeholder for now
    availability?: {
        day: string;
        isAvailable: boolean;
        startTime: string;
        endTime: string;
    }[]; // JSONB: [{ day: 'Lundi', startTime: '09:00', endTime: '17:00', isAvailable: true }, ...]
    isOnline: boolean; // Placeholder for now (Realtime)
}

export interface DoctorFilters {
    specialty?: string;
    province?: string;
    city?: string;
    searchQuery?: string;
}
