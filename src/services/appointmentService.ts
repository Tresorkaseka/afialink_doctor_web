import { supabase } from './supabaseClient';
import type { Appointment, AppointmentStatus } from '../types/appointment';

export const appointmentService = {
    /**
     * Get appointments for a specific doctor
     */
    getDoctorAppointments: async (doctorId: string): Promise<Appointment[]> => {
        try {
            const { data, error } = await supabase
                .from('appointments')
                .select(`
                    *,
                    patient:patient_id (
                        full_name,
                        avatar_url
                    )
                `)
                .eq('doctor_id', doctorId)
                .order('scheduled_at', { ascending: true });

            if (error) throw error;
            return data as unknown as Appointment[];
        } catch (error) {
            console.error('Error fetching doctor appointments:', error);
            return [];
        }
    },

    /**
     * Get statistics for the dashboard
     */
    getDashboardStats: async (doctorId: string) => {
        try {
            const now = new Date();
            const startOfDay = new Date(now.setHours(0, 0, 0, 0)).toISOString();
            const endOfDay = new Date(now.setHours(23, 59, 59, 999)).toISOString();

            // 1. Appointments Today
            const { count: todayCount, error: todayError } = await supabase
                .from('appointments')
                .select('*', { count: 'exact', head: true })
                .eq('doctor_id', doctorId)
                .neq('status', 'cancelled')
                .gte('scheduled_at', startOfDay)
                .lte('scheduled_at', endOfDay);

            // 2. Pending Appointments (Total)
            const { count: pendingCount, error: pendingError } = await supabase
                .from('appointments')
                .select('*', { count: 'exact', head: true })
                .eq('doctor_id', doctorId)
                .eq('status', 'pending');

            if (todayError) throw todayError;
            if (pendingError) throw pendingError;

            return {
                today: todayCount || 0,
                pending: pendingCount || 0
            };
        } catch (error) {
            console.error('Error fetching dashboard stats:', error);
            return { today: 0, pending: 0 };
        }
    },

    /**
     * Get patient growth stats (last 12 months)
     */
    getPatientGrowthStats: async (doctorId: string) => {
        try {
            const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
            const today = new Date();
            const currentYear = today.getFullYear();

            // 1. Fetch all active patient links with created_at
            const { data: links, error } = await supabase
                .from('patient_doctor_links')
                .select('created_at')
                .eq('doctor_id', doctorId)
                .eq('is_active', true);

            if (error) throw error;

            // 2. Initialize counters
            const currentYearCounts = new Array(12).fill(0);
            const lastYearCounts = new Array(12).fill(0);

            // 3. Aggregate real data
            if (links) {
                links.forEach((link: any) => {
                    const formDate = new Date(link.created_at);
                    const month = formDate.getMonth();
                    const year = formDate.getFullYear();

                    if (year === currentYear) {
                        currentYearCounts[month]++;
                    } else if (year === currentYear - 1) {
                        lastYearCounts[month]++;
                    }
                });
            }

            // Transform for Recharts
            return months.map((month, index) => ({
                name: month,
                patients: index <= today.getMonth() ? currentYearCounts[index] : null,
                lastYear: lastYearCounts[index]
            }));

        } catch (error) {
            console.error('Error fetching patient growth:', error);
            // Return empty structure on error
            return Array(12).fill(0).map((_, i) => ({
                name: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'][i],
                patients: 0,
                lastYear: 0
            }));
        }
    },

    /**
     * Get patient highlights (New vs Total)
     */
    getPatientHighlights: async (doctorId: string) => {
        try {
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

            // 1. Total Active Patients
            const { count: total, error: totalError } = await supabase
                .from('patient_doctor_links')
                .select('*', { count: 'exact', head: true })
                .eq('doctor_id', doctorId)
                .eq('is_active', true);

            // 2. New Patients (This Month)
            const { count: newPatients, error: newError } = await supabase
                .from('patient_doctor_links')
                .select('*', { count: 'exact', head: true })
                .eq('doctor_id', doctorId)
                .eq('is_active', true)
                .gte('created_at', startOfMonth);

            if (totalError) throw totalError;
            if (newError) throw newError;

            const safeTotal = total || 0;
            const safeNew = newPatients || 0;

            return {
                total: safeTotal,
                new: safeNew,
                old: Math.max(0, safeTotal - safeNew),
                growth: safeTotal > 0 ? Math.round((safeNew / safeTotal) * 100) : 0
            };
        } catch (error) {
            console.error('Error fetching patient highlights:', error);
            return { total: 0, new: 0, old: 0, growth: 0 };
        }
    },

    /**
     * Get gender distribution stats
     */
    getGenderStats: async (doctorId: string) => {
        try {
            // Using raw select to get patient gender
            const { data, error } = await supabase
                .from('patient_doctor_links')
                .select(`
                    patient:patient_id (
                        gender
                    )
                `)
                .eq('doctor_id', doctorId)
                .eq('is_active', true);

            if (error) throw error;

            let male = 0;
            let female = 0;

            if (data) {
                data.forEach((item: any) => {
                    const g = item.patient?.gender?.toLowerCase()?.trim();
                    if (g === 'masculin' || g === 'homme' || g === 'male' || g === 'm') male++;
                    else if (g === 'féminin' || g === 'femme' || g === 'female' || g === 'f') female++;
                });
            }

            const total = male + female;
            if (total === 0) return { male: 0, female: 0, malePercentage: 0, femalePercentage: 0 };

            return {
                male,
                female,
                malePercentage: Math.round((male / total) * 100),
                femalePercentage: Math.round((female / total) * 100)
            };
        } catch (error) {
            console.error('Error fetching gender stats:', error);
            return { male: 0, female: 0, malePercentage: 0, femalePercentage: 0 };
        }
    },

    /**
     * Get recent patients
     */
    getRecentPatients: async (doctorId: string) => {
        try {
            // Get actual recent confirmed/completed appointments
            const { data, error } = await supabase
                .from('appointments')
                .select(`
                    patient:patient_id (
                        id,
                        full_name,
                        avatar_url,
                        gender,
                        date_of_birth
                    ),
                    scheduled_at
                `)
                .eq('doctor_id', doctorId)
                .in('status', ['confirmed', 'completed'])
                .order('scheduled_at', { ascending: false })
                .limit(20); // Fetch more to filter duplicates

            if (error) throw error;

            const uniquePatients = new Map();
            if (data) {
                data.forEach((appt: any) => {
                    if (appt.patient && !uniquePatients.has(appt.patient.id)) {
                        uniquePatients.set(appt.patient.id, {
                            ...appt.patient,
                            last_visit: appt.scheduled_at
                        });
                    }
                });
            }

            return Array.from(uniquePatients.values()).slice(0, 5);
        } catch (error) {
            console.error('Error fetching recent patients:', error);
            return [];
        }
    },

    /**
     * Update appointment status
     */
    updateStatus: async (id: string, status: AppointmentStatus): Promise<boolean> => {
        try {
            const { error } = await supabase
                .from('appointments')
                .update({ status })
                .eq('id', id);

            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error updating appointment status:', error);
            return false;
        }
    },

    /**
     * Initialize video call.
     * Reuse an existing room first so doctor and patient cannot diverge into
     * different Jitsi rooms if the doctor reopens the consultation modal.
     */
    initializeVideoCall: async (appointmentId: string) => {
        try {
            const existingRoom = await supabase.functions.invoke('video-call', {
                body: {
                    appointmentId,
                    action: 'get-room'
                }
            });

            if (existingRoom.data?.roomUrl) {
                return existingRoom.data;
            }

            const { data, error } = await supabase.functions.invoke('video-call', {
                body: {
                    appointmentId,
                    action: 'create-room'
                }
            });

            if (error) throw error;
            if (data?.error) throw new Error(data.error);

            return data; // Returns { roomUrl, roomName }
        } catch (error) {
            console.error('Error initializing video call:', error);
            return null;
        }
    },

    /**
     * End video call
     */
    endVideoCall: async (appointmentId: string) => {
        try {
            const { error } = await supabase.functions.invoke('video-call', {
                body: {
                    appointmentId,
                    action: 'end-call'
                }
            });

            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error ending video call:', error);
            return false;
        }
    }
};
