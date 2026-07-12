import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../services/supabaseClient';
import type { Doctor } from '../types/doctor';

interface AuthContextType {
    session: Session | null;
    user: User | null;
    doctor: Doctor | null;
    loading: boolean;
    signOut: () => Promise<void>;
    refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [session, setSession] = useState<Session | null>(null);
    const [user, setUser] = useState<User | null>(null);
    const [doctor, setDoctor] = useState<Doctor | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchDoctorProfile = async (userId: string) => {
        try {
            const { data } = await supabase
                .from('doctor_details')
                .select(`
                    *,
                    profiles:doctor_id (
                        full_name,
                        avatar_url
                    )
                `)
                .eq('doctor_id', userId)
                .single();

            if (data) {
                // Map to Doctor type
                const doc: Doctor = {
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
                    availability: data.availability || [], // Include availability!
                    // Mock data for now until we have tables/logic
                    rating: 5.0,
                    reviews: 0,
                    available: 'Dispo',
                    isOnline: true
                };
                setDoctor(doc);
            } else {
                setDoctor(null);
            }
        } catch (error) {
            console.error("Error fetching doctor:", error);
            setDoctor(null);
        }
    };

    const initSession = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
            await fetchDoctorProfile(session.user.id);
        } else {
            setDoctor(null);
        }
        setLoading(false);
    };

    useEffect(() => {
        initSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            setUser(session?.user ?? null);
            if (session?.user) {
                // Don't set loading true here to avoid flickering, just fetch
                fetchDoctorProfile(session.user.id);
            } else {
                setDoctor(null);
                setLoading(false);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const signOut = async () => {
        await supabase.auth.signOut();
        setDoctor(null);
        setUser(null);
        setSession(null);
    };

    const refreshSession = async () => {
        await initSession();
    };

    const value = {
        session,
        user,
        doctor,
        loading,
        signOut,
        refreshSession
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
