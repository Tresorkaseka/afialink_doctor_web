import { supabase } from './supabaseClient';
import type { DoctorProfile } from '../types';

export const authService = {
    /**
     * Sign in with email and password
     */
    signIn: async (email: string, password: string): Promise<{
        success: boolean;
        error?: string;
        user?: DoctorProfile;
    }> => {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) {
                return { success: false, error: error.message };
            }

            if (!data.user) {
                return { success: false, error: 'Échec de la connexion' };
            }

            // Verify this user is a doctor
            const { data: doctorDetails, error: doctorError } = await supabase
                .from('doctor_details')
                .select('*')
                .eq('doctor_id', data.user.id)
                .single();

            if (doctorError || !doctorDetails) {
                // Not a doctor - sign out and return error
                await supabase.auth.signOut();
                return {
                    success: false,
                    error: 'Ce compte n\'est pas un compte médecin. Veuillez utiliser l\'application patient.'
                };
            }

            // Get profile info
            const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', data.user.id)
                .single();

            const doctorProfile: DoctorProfile = {
                id: data.user.id,
                full_name: profile?.full_name || data.user.email?.split('@')[0] || 'Docteur',
                email: data.user.email,
                avatar_url: profile?.avatar_url,
                specialty: doctorDetails.speciality,
                bio: doctorDetails.bio,
                city: doctorDetails.city,
                province: doctorDetails.province,
                consultation_fee: doctorDetails.consultation_fee,
                is_verified: doctorDetails.is_verified,
            };

            return { success: true, user: doctorProfile };

        } catch (error) {
            console.error('Sign in error:', error);
            return { success: false, error: 'Une erreur est survenue lors de la connexion' };
        }
    },

    /**
     * Sign out
     */
    signOut: async (): Promise<boolean> => {
        try {
            await supabase.auth.signOut();
            return true;
        } catch (error) {
            console.error('Sign out error:', error);
            return false;
        }
    },

    /**
     * Get current session
     */
    getSession: async () => {
        const { data: { session } } = await supabase.auth.getSession();
        return session;
    },

    /**
     * Get current doctor profile
     */
    getCurrentDoctor: async (): Promise<DoctorProfile | null> => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return null;

            const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            const { data: doctorDetails } = await supabase
                .from('doctor_details')
                .select('*')
                .eq('doctor_id', user.id)
                .single();

            if (!doctorDetails) return null;

            return {
                id: user.id,
                full_name: profile?.full_name || 'Docteur',
                email: user.email,
                avatar_url: profile?.avatar_url,
                specialty: doctorDetails.speciality,
                bio: doctorDetails.bio,
                city: doctorDetails.city,
                province: doctorDetails.province,
                consultation_fee: doctorDetails.consultation_fee,
                is_verified: doctorDetails.is_verified,
            };

        } catch (error) {
            console.error('Error getting current doctor:', error);
            return null;
        }
    },

    /**
     * Subscribe to auth changes
     */
    onAuthStateChange: (callback: (event: string, session: any) => void) => {
        return supabase.auth.onAuthStateChange(callback);
    },
};
