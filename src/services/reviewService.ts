import { supabase } from './supabaseClient';

export interface DoctorRatingStats {
    averageRating: number;
    totalReviews: number;
}

export const reviewService = {
    /**
     * Récupérer les statistiques de notation d'un médecin
     */
    getDoctorRatingStats: async (doctorId: string): Promise<DoctorRatingStats> => {
        try {
            const { data: reviews, error } = await supabase
                .from('doctor_reviews')
                .select('rating')
                .eq('doctor_id', doctorId);

            if (error) throw error;

            if (!reviews || reviews.length === 0) {
                return { averageRating: 0, totalReviews: 0 };
            }

            const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
            const averageRating = Math.round((totalRating / reviews.length) * 10) / 10;

            return {
                averageRating,
                totalReviews: reviews.length
            };
        } catch (error) {
            console.error('Error fetching rating stats:', error);
            return { averageRating: 0, totalReviews: 0 };
        }
    },

    /**
     * Compter le nombre total de consultations (rendez-vous complétés)
     */
    getTotalConsultations: async (doctorId: string): Promise<number> => {
        try {
            const { count, error } = await supabase
                .from('appointments')
                .select('id', { count: 'exact', head: true })
                .eq('doctor_id', doctorId)
                .eq('status', 'completed');

            if (error) throw error;
            return count || 0;
        } catch (error) {
            console.error('Error fetching consultations count:', error);
            return 0;
        }
    }
};

