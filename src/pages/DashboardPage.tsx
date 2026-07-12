

import { useAuth } from '../contexts/AuthContext';
import { useDashboardStats } from '../hooks/useDashboardStats';
import { appointmentService } from '../services/appointmentService';
import { DashboardCharts } from '../components/dashboard/DashboardCharts';
import { AppointmentTimeline } from '../components/dashboard/AppointmentTimeline';
import { RecentActivityList } from '../components/dashboard/RecentActivityList';
import { useEffect, useState } from 'react';
import '../components/dashboard/Dashboard.css';
import type { Appointment } from '../types';

export const DashboardPage = () => {
    const { user, doctor } = useAuth();
    const { stats, loading, refreshStats } = useDashboardStats();
    const [appointments, setAppointments] = useState<Appointment[]>([]);

    useEffect(() => {
        const fetchAppointments = async () => {
            if (user) {
                const data = await appointmentService.getDoctorAppointments(user.id);
                setAppointments(data);
            }
        };
        fetchAppointments();
    }, [user]);

    const handleAction = async (id: string, action: 'confirm' | 'cancel') => {
        if (action === 'confirm') {
            await appointmentService.updateStatus(id, 'confirmed');
        } else {
            await appointmentService.updateStatus(id, 'cancelled');
        }
        refreshStats();
        // Refresh appointments list as well
        if (user) {
            const data = await appointmentService.getDoctorAppointments(user.id);
            setAppointments(data);
        }
    };

    const handleJoinCall = async (id: string) => {
        // Implement join call logic
        console.log('Joining call:', id);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-[#4A90E2] border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    const getGreeting = () => {
        const hour = new Date().getHours();
        return hour >= 18 || hour < 5 ? 'Bonsoir' : 'Bonjour';
    };

    const formatDoctorName = (name: string | undefined | null) => {
        if (!name) return '';
        const cleanName = name.trim();
        // Check if starts with "Dr" or "Dr." (case insensitive)
        if (/^dr\.?\s/i.test(cleanName)) {
            return cleanName;
        }
        return `Dr. ${cleanName}`;
    };

    return (
        <div className="dashboard-container">
            {/* Header / Welcome Banner */}
            <div className="dashboard-header">
                <div className="dashboard-welcome-banner">
                    <div className="welcome-content">
                        <h1>{getGreeting()}, {formatDoctorName(doctor?.name || user?.user_metadata?.full_name)}</h1>
                        <p>Voici un aperçu de votre activité aujourd'hui</p>
                    </div>

                    <div className="welcome-actions">
                        <span className="date-badge">
                            {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                        </span>

                        <div className="header-profile-btn">
                            {doctor?.avatarUrl || user?.user_metadata?.avatar_url ? (
                                <img src={doctor?.avatarUrl || user?.user_metadata?.avatar_url} alt="" />
                            ) : (
                                <span className="text-[#4A90E2] font-bold text-lg">
                                    {(doctor?.name || user?.user_metadata?.full_name)?.charAt(0)}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Charts Section (Top) */}
            <DashboardCharts
                patientGrowth={stats.patientGrowth}
                genderStats={stats.genderStats}
                patientHighlights={stats.patientHighlights}
            />

            {/* Bottom Grid: Timeline & Activity */}
            <div className="bottom-grid">
                {/* Agenda (2/3 width) */}
                <div>
                    <AppointmentTimeline
                        appointments={appointments}
                        onJoinCall={handleJoinCall}
                    />
                </div>

                {/* Right Lists (1/3 width) */}
                <div style={{ height: '100%' }}>
                    {/* Filtre pending appointments depuis le state local si non dispo dans stats */}
                    <RecentActivityList
                        pendingAppointments={appointments.filter(a => a.status === 'pending')}
                        recentPatients={stats.recentPatients}
                        onAction={handleAction}
                    />
                </div>
            </div>
        </div>
    );
};
