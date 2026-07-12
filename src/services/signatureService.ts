import { supabase } from './supabaseClient';
import type { DoctorSignature } from '../types/prescription';

export const signatureService = {
    /**
     * Récupérer la signature du médecin
     */
    getSignature: async (doctorId: string): Promise<DoctorSignature | null> => {
        try {
            const { data, error } = await supabase
                .from('doctor_signatures')
                .select('*')
                .eq('doctor_id', doctorId)
                .single();

            if (error && error.code !== 'PGRST116') { // No rows found is OK
                throw error;
            }

            return data;
        } catch (error) {
            console.error('[SignatureService] Error fetching signature:', error);
            return null;
        }
    },

    /**
     * Sauvegarder ou mettre à jour la signature du médecin
     */
    saveSignature: async (
        doctorId: string,
        signatureDataUrl: string
    ): Promise<boolean> => {
        try {
            // Utiliser upsert pour créer ou mettre à jour
            const { error } = await supabase
                .from('doctor_signatures')
                .upsert({
                    doctor_id: doctorId,
                    signature_data_url: signatureDataUrl,
                    updated_at: new Date().toISOString()
                }, {
                    onConflict: 'doctor_id'
                });

            if (error) throw error;

            console.log('[SignatureService] Signature saved for doctor:', doctorId);
            return true;
        } catch (error) {
            console.error('[SignatureService] Error saving signature:', error);
            return false;
        }
    },

    /**
     * Supprimer la signature du médecin
     */
    deleteSignature: async (doctorId: string): Promise<boolean> => {
        try {
            const { error } = await supabase
                .from('doctor_signatures')
                .delete()
                .eq('doctor_id', doctorId);

            if (error) throw error;

            console.log('[SignatureService] Signature deleted for doctor:', doctorId);
            return true;
        } catch (error) {
            console.error('[SignatureService] Error deleting signature:', error);
            return false;
        }
    }
};
