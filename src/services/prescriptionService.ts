import { supabase } from './supabaseClient';
import type { Prescription, PrescriptionFormData } from '../types/prescription';

export const prescriptionService = {
    /**
     * Récupérer toutes les ordonnances du médecin connecté
     */
    getPrescriptions: async (doctorId: string): Promise<Prescription[]> => {
        try {
            const { data, error } = await supabase
                .from('prescriptions')
                .select(`
                    *,
                    items:prescription_items (*)
                `)
                .eq('doctor_id', doctorId)
                .order('prescription_date', { ascending: false });

            if (error) throw error;

            const prescriptions = (data || []) as unknown as Prescription[];
            if (prescriptions.length === 0) return [];

            const patientIds = Array.from(
                new Set(
                    prescriptions
                        .map((p) => p.patient_id)
                        .filter((id): id is string => Boolean(id))
                )
            );

            if (patientIds.length === 0) return prescriptions;

            const { data: profiles, error: profilesError } = await supabase
                .from('profiles')
                .select('id, full_name, avatar_url')
                .in('id', patientIds);

            if (profilesError) {
                console.error('[PrescriptionService] Error fetching patient profiles:', profilesError);
                return prescriptions;
            }

            const profileMap = new Map(
                (profiles || []).map((profile: { id: string; full_name: string; avatar_url: string | null }) => [
                    profile.id,
                    {
                        full_name: profile.full_name,
                        avatar_url: profile.avatar_url
                    }
                ])
            );

            return prescriptions.map((prescription) => ({
                ...prescription,
                patient: profileMap.get(prescription.patient_id) || prescription.patient
            }));
        } catch (error) {
            console.error('[PrescriptionService] Error fetching prescriptions:', error);
            return [];
        }
    },

    /**
     * Récupérer une ordonnance par ID
     */
    getPrescriptionById: async (id: string): Promise<Prescription | null> => {
        try {
            const { data, error } = await supabase
                .from('prescriptions')
                .select(`
                    *,
                    items:prescription_items (*)
                `)
                .eq('id', id)
                .single();

            if (error) throw error;

            const prescription = data as unknown as Prescription;

            const { data: patientProfile, error: patientError } = await supabase
                .from('profiles')
                .select('full_name, avatar_url')
                .eq('id', prescription.patient_id)
                .maybeSingle();

            if (patientError) {
                console.error('[PrescriptionService] Error fetching patient profile:', patientError);
            }

            const { data: doctorProfile, error: doctorError } = await supabase
                .from('profiles')
                .select('full_name')
                .eq('id', prescription.doctor_id)
                .maybeSingle();

            if (doctorError) {
                console.error('[PrescriptionService] Error fetching doctor profile:', doctorError);
            }

            return {
                ...prescription,
                patient: patientProfile
                    ? {
                        full_name: patientProfile.full_name,
                        avatar_url: patientProfile.avatar_url
                    }
                    : prescription.patient,
                doctor: doctorProfile
                    ? {
                        full_name: doctorProfile.full_name
                    }
                    : prescription.doctor
            };
        } catch (error) {
            console.error('[PrescriptionService] Error fetching prescription:', error);
            return null;
        }
    },

    /**
     * Créer une nouvelle ordonnance avec ses items
     */
    createPrescription: async (
        doctorId: string,
        formData: PrescriptionFormData
    ): Promise<Prescription | null> => {
        try {
            // 1. Créer l'ordonnance principale
            const { data: prescription, error: prescriptionError } = await supabase
                .from('prescriptions')
                .insert({
                    doctor_id: doctorId,
                    patient_id: formData.patient_id,
                    appointment_id: formData.appointment_id || null,
                    diagnosis: formData.diagnosis,
                    notes: formData.notes || null,
                    signature_url: formData.signature_data_url,
                    prescription_date: new Date().toISOString()
                })
                .select()
                .single();

            if (prescriptionError) throw prescriptionError;

            // 2. Créer les items de l'ordonnance
            if (formData.items.length > 0) {
                const items = formData.items.map(item => ({
                    prescription_id: prescription.id,
                    medication_name: item.medication_name,
                    dosage: item.dosage,
                    frequency: item.frequency,
                    duration: item.duration,
                    instructions: item.instructions || null
                }));

                const { error: itemsError } = await supabase
                    .from('prescription_items')
                    .insert(items);

                if (itemsError) throw itemsError;
            }

            console.log('[PrescriptionService] Prescription created:', prescription.id);
            return prescription as unknown as Prescription;
        } catch (error) {
            console.error('[PrescriptionService] Error creating prescription:', error);
            return null;
        }
    },

    /**
     * Mettre à jour l'URL du PDF généré
     */
    updatePdfUrl: async (prescriptionId: string, pdfUrl: string): Promise<boolean> => {
        try {
            const { error } = await supabase
                .from('prescriptions')
                .update({ pdf_url: pdfUrl })
                .eq('id', prescriptionId);

            if (error) throw error;
            return true;
        } catch (error) {
            console.error('[PrescriptionService] Error updating PDF URL:', error);
            return false;
        }
    },

    /**
     * Supprimer une ordonnance
     */
    deletePrescription: async (id: string): Promise<boolean> => {
        try {
            const { error } = await supabase
                .from('prescriptions')
                .delete()
                .eq('id', id);

            if (error) throw error;
            console.log('[PrescriptionService] Prescription deleted:', id);
            return true;
        } catch (error) {
            console.error('[PrescriptionService] Error deleting prescription:', error);
            return false;
        }
    },

    /**
     * Upload PDF vers Supabase Storage
     */
    uploadPdf: async (
        prescriptionId: string,
        pdfBlob: Blob,
        fileName: string
    ): Promise<string | null> => {
        try {
            const filePath = `prescriptions/${prescriptionId}/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('medical-documents')
                .upload(filePath, pdfBlob, {
                    contentType: 'application/pdf',
                    upsert: true
                });

            if (uploadError) throw uploadError;

            // Récupérer l'URL publique
            const { data: urlData } = supabase.storage
                .from('medical-documents')
                .getPublicUrl(filePath);

            const pdfUrl = urlData.publicUrl;

            // Mettre à jour l'ordonnance avec l'URL
            await prescriptionService.updatePdfUrl(prescriptionId, pdfUrl);

            console.log('[PrescriptionService] PDF uploaded:', pdfUrl);
            return pdfUrl;
        } catch (error) {
            console.error('[PrescriptionService] Error uploading PDF:', error);
            return null;
        }
    },

    /**
     * Récupérer les patients liés au médecin (pour le dropdown)
     */
    getLinkedPatients: async (doctorId: string): Promise<{ id: string; full_name: string }[]> => {
        try {
            const { data, error } = await supabase
                .from('patient_doctor_links')
                .select(`
                    patient:patient_id (
                        id,
                        full_name
                    )
                `)
                .eq('doctor_id', doctorId);

            if (error) throw error;

            // Extraire les patients du résultat avec type casting
            const patients = (data || []) as unknown as { patient: { id: string; full_name: string } | null }[];
            return patients
                .map(link => link.patient)
                .filter((p): p is { id: string; full_name: string } => p !== null);
        } catch (error) {
            console.error('[PrescriptionService] Error fetching linked patients:', error);
            return [];
        }
    }
};
