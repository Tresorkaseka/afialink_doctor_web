import { supabase } from './supabaseClient';
import type { Doctor } from '../types/doctor';

export const doctorService = {
    /**
     * Get current doctor profile
     */
    getDoctorProfile: async (userId: string): Promise<Doctor | null> => {
        try {
            const { data, error } = await supabase
                .from('doctor_details')
                .select(`
                    *,
                    profiles:doctor_id (
                        full_name,
                        avatar_url,
                        id
                    )
                `)
                .eq('doctor_id', userId)
                .single();

            if (error) throw error;
            if (!data) return null;

            // Map to Doctor interface
            return {
                id: data.doctor_id,
                name: data.profiles?.full_name || 'Docteur',
                specialty: data.speciality,
                bio: data.bio,
                consultationFee: data.consultation_fee,
                isVerified: data.is_verified,
                avatarUrl: data.profiles?.avatar_url || null,
                city: data.city,
                province: data.province,
                yearsOfExperience: data.years_of_experience || 0,
                rating: 5.0, // TODO: Récupérer depuis doctor_reviews
                reviews: 0, // TODO: Récupérer depuis doctor_reviews
                available: 'Dispo', // Mock
                availability: data.availability || [],
                isOnline: true // Mock
            };
        } catch (error) {
            console.error('Error fetching doctor profile:', error);
            return null;
        }
    },

    /**
     * Update doctor profile
     */
    updateProfile: async (doctorId: string, updates: Partial<Doctor>) => {
        try {
            // Split updates between 'profiles' and 'doctor_details' tables
            const profileUpdates: any = {};
            const detailsUpdates: any = {};

            if (updates.name) profileUpdates.full_name = updates.name;
            if (updates.avatarUrl !== undefined) profileUpdates.avatar_url = updates.avatarUrl;

            if (updates.specialty) detailsUpdates.speciality = updates.specialty;
            if (updates.bio) detailsUpdates.bio = updates.bio;
            if (updates.consultationFee) detailsUpdates.consultation_fee = updates.consultationFee;
            if (updates.city) detailsUpdates.city = updates.city;
            if (updates.province) detailsUpdates.province = updates.province;
            if (updates.yearsOfExperience !== undefined) detailsUpdates.years_of_experience = updates.yearsOfExperience;
            if (updates.availability) detailsUpdates.availability = updates.availability;

            console.log('[DoctorService] Updating profile for:', doctorId);
            console.log('[DoctorService] Profile updates:', profileUpdates);
            console.log('[DoctorService] Details updates:', detailsUpdates);

            // Update profiles table
            if (Object.keys(profileUpdates).length > 0) {
                const { error: profileError } = await supabase
                    .from('profiles')
                    .update(profileUpdates)
                    .eq('id', doctorId);

                if (profileError) {
                    console.error('[DoctorService] Error updating profiles:', profileError);
                    throw profileError;
                }
                console.log('[DoctorService] Profiles updated successfully');
            }

            // Update doctor_details table
            if (Object.keys(detailsUpdates).length > 0) {
                const { error: detailsError } = await supabase
                    .from('doctor_details')
                    .update(detailsUpdates)
                    .eq('doctor_id', doctorId);

                if (detailsError) {
                    console.error('[DoctorService] Error updating doctor_details:', detailsError);
                    throw detailsError;
                }
                console.log('[DoctorService] Doctor details updated successfully');
            }

            return true;
        } catch (error) {
            console.error('[DoctorService] Error updating profile:', error);
            return false;
        }
    }
};
