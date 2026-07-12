import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { appointmentService } from '../services/appointmentService';
import { chatService } from '../services/chatService';
import { reviewService } from '../services/reviewService';

export const useDashboardStats = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState({
        todayAppointments: 0,
        pendingAppointments: 0,
        unreadMessages: 0,
        averageRating: 0,
        totalReviews: 0,
        totalConsultations: 0,
        patientGrowth: [] as any[],
        genderStats: { male: 0, female: 0, malePercentage: 0, femalePercentage: 0 },
        recentPatients: [] as any[],
        patientHighlights: { total: 0, new: 0, old: 0, growth: 0 }
    });
    const [loading, setLoading] = useState(true);

    const fetchStats = useCallback(async () => {
        if (!user) return;

        try {
            // Parallel fetch
            const [apptStats, msgCount, ratingStats, consultationsCount, patientGrowth, genderStats, recentPatients, patientHighlights] = await Promise.all([
                appointmentService.getDashboardStats(user.id),
                chatService.getTotalUnreadCount(user.id),
                reviewService.getDoctorRatingStats(user.id),
                reviewService.getTotalConsultations(user.id),
                appointmentService.getPatientGrowthStats(user.id),
                appointmentService.getGenderStats(user.id),
                appointmentService.getRecentPatients(user.id),
                appointmentService.getPatientHighlights(user.id)
            ]);

            setStats({
                todayAppointments: apptStats.today,
                pendingAppointments: apptStats.pending,
                unreadMessages: msgCount,
                averageRating: ratingStats.averageRating,
                totalReviews: ratingStats.totalReviews,
                totalConsultations: consultationsCount,
                patientGrowth,
                genderStats,
                recentPatients,
                patientHighlights
            });
        } catch (error) {
            console.error('Error fetching dashboard stats:', error);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchStats();

        // Listen for refresh events from other components
        const handleRefresh = () => {
            fetchStats();
        };

        window.addEventListener('refresh-dashboard-stats', handleRefresh);

        return () => {
            window.removeEventListener('refresh-dashboard-stats', handleRefresh);
        };
    }, [fetchStats]);

    return { stats, loading, refreshStats: fetchStats };
};
