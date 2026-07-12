import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { appointmentService } from '../services/appointmentService';
import type { Appointment, AppointmentStatus } from '../types/appointment';
import { Calendar, Clock, CheckCircle, XCircle, MessageSquare, Loader2, Video, Users } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { VideoConsultationModal } from '../components/VideoConsultationModal';
import './AppointmentsPage.css';

export const AppointmentsPage = () => {
    const { doctor } = useAuth();
    const navigate = useNavigate();
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'upcoming' | 'pending' | 'past'>('upcoming');
    const [processingId, setProcessingId] = useState<string | null>(null);

    // Video Call State
    const [videoModalOpen, setVideoModalOpen] = useState(false);
    const [activeCallAppointment, setActiveCallAppointment] = useState<{ id: string, patientName: string } | null>(null);

    useEffect(() => {
        if (doctor) {
            loadAppointments();
        }
    }, [doctor]);

    const loadAppointments = async () => {
        if (!doctor) return;
        setLoading(true);
        try {
            const data = await appointmentService.getDoctorAppointments(doctor.id);
            const sorted = data.sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime());
            setAppointments(sorted);
        } catch (error) {
            console.error('Error fetching appointments:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (id: string, status: AppointmentStatus) => {
        setProcessingId(id);
        try {
            const success = await appointmentService.updateStatus(id, status);
            if (success) {
                setAppointments(prev => prev.map(appt =>
                    appt.id === id ? { ...appt, status } : appt
                ));
            }
        } catch (error) {
            console.error('Error updating status:', error);
        } finally {
            setProcessingId(null);
        }
    };

    const filteredAppointments = appointments.filter(appt => {
        if (activeTab === 'pending') return appt.status === 'pending';
        if (activeTab === 'upcoming') return appt.status === 'confirmed';
        if (activeTab === 'past') return appt.status === 'completed' || appt.status === 'cancelled';
        return true;
    });

    const startVideoCall = (appointment: Appointment) => {
        setActiveCallAppointment({
            id: appointment.id,
            patientName: appointment.patient?.full_name || 'Patient'
        });
        setVideoModalOpen(true);
    };

    // Calculate statistics
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = appointments.filter(appt => {
        const apptDate = new Date(appt.scheduled_at);
        apptDate.setHours(0, 0, 0, 0);
        return apptDate.getTime() === today.getTime() && appt.status === 'confirmed';
    }).length;

    const pendingCount = appointments.filter(appt => appt.status === 'pending').length;
    const completedCount = appointments.filter(appt => appt.status === 'completed').length;

    if (loading) {
        return (
            <div className="appointments-loading">
                <Loader2 className="spinner-icon" size={32} />
                <p>Chargement...</p>
            </div>
        );
    }

    return (
        <div className="appointments-page">
            {/* Header - Same style as Dashboard */}
            <div className="appointments-header">
                <div className="header-left">
                    <h1>Mes Rendez-vous</h1>
                    <p>Gérez vos consultations et demandes de patients</p>
                </div>
            </div>

            {/* Stats Grid - Same as Dashboard */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon today">
                        <Calendar size={24} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-value">{todayCount}</span>
                        <span className="stat-label">Aujourd'hui</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon pending">
                        <Clock size={24} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-value">{pendingCount}</span>
                        <span className="stat-label">En attente</span>
                    </div>
                    {pendingCount > 0 && <div className="stat-badge warning">À traiter</div>}
                </div>

                <div className="stat-card">
                    <div className="stat-icon completed">
                        <CheckCircle size={24} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-value">{completedCount}</span>
                        <span className="stat-label">Complétés</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon messages">
                        <Users size={24} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-value">{appointments.length}</span>
                        <span className="stat-label">Total patients</span>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="appointments-tabs">
                <button
                    className={`tab-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
                    onClick={() => setActiveTab('upcoming')}
                >
                    <Calendar size={18} />
                    À venir
                    <span className="tab-count">{appointments.filter(a => a.status === 'confirmed').length}</span>
                </button>
                <button
                    className={`tab-btn ${activeTab === 'pending' ? 'active' : ''}`}
                    onClick={() => setActiveTab('pending')}
                >
                    <Clock size={18} />
                    En attente
                    {pendingCount > 0 && <span className="tab-count warning">{pendingCount}</span>}
                </button>
                <button
                    className={`tab-btn ${activeTab === 'past' ? 'active' : ''}`}
                    onClick={() => setActiveTab('past')}
                >
                    <CheckCircle size={18} />
                    Historique
                </button>
            </div>

            {/* Appointments List */}
            <div className="appointments-list">
                {filteredAppointments.length === 0 ? (
                    <div className="empty-state">
                        <Calendar size={48} />
                        <h3>Aucun rendez-vous</h3>
                        <p>Aucun rendez-vous dans cette section</p>
                    </div>
                ) : (
                    filteredAppointments.map(appt => (
                        <div key={appt.id} className="appointment-card">
                            <div className="appointment-avatar">
                                {appt.patient?.avatar_url ? (
                                    <img src={appt.patient.avatar_url} alt={appt.patient.full_name} />
                                ) : (
                                    <span>{(appt.patient?.full_name || 'P').charAt(0)}</span>
                                )}
                            </div>

                            <div className="appointment-info">
                                <h4>{appt.patient?.full_name || 'Patient Inconnu'}</h4>
                                <div className="appointment-meta">
                                    <span className="meta-item">
                                        <Calendar size={14} />
                                        {format(new Date(appt.scheduled_at), 'dd MMM yyyy', { locale: fr })}
                                    </span>
                                    <span className="meta-item">
                                        <Clock size={14} />
                                        {format(new Date(appt.scheduled_at), 'HH:mm', { locale: fr })}
                                    </span>
                                    <span className={`type-badge ${appt.type}`}>
                                        {appt.type === 'video' ? '📹 Vidéo' : '🏥 Présentiel'}
                                    </span>
                                </div>
                            </div>

                            <div className="appointment-actions">
                                {appt.status === 'pending' && (
                                    <>
                                        <button
                                            className="action-btn reject"
                                            onClick={() => handleStatusUpdate(appt.id, 'cancelled')}
                                            disabled={processingId === appt.id}
                                        >
                                            <XCircle size={16} />
                                            Refuser
                                        </button>
                                        <button
                                            className="action-btn accept"
                                            onClick={() => handleStatusUpdate(appt.id, 'confirmed')}
                                            disabled={processingId === appt.id}
                                        >
                                            <CheckCircle size={16} />
                                            Accepter
                                        </button>
                                    </>
                                )}

                                {appt.status === 'confirmed' && (
                                    <>
                                        <button
                                            className="action-btn secondary"
                                            onClick={() => navigate('/messages', { state: { selectedPatientId: appt.patient_id } })}
                                        >
                                            <MessageSquare size={16} />
                                        </button>
                                        {appt.type === 'video' && (
                                            <button
                                                className="action-btn video"
                                                onClick={() => startVideoCall(appt)}
                                            >
                                                <Video size={16} />
                                                Démarrer
                                            </button>
                                        )}
                                        <button
                                            className="action-btn cancel"
                                            onClick={() => handleStatusUpdate(appt.id, 'cancelled')}
                                        >
                                            Annuler
                                        </button>
                                    </>
                                )}

                                {appt.status === 'cancelled' && (
                                    <span className="status-tag cancelled">
                                        <XCircle size={14} /> Annulé
                                    </span>
                                )}

                                {appt.status === 'completed' && (
                                    <span className="status-tag completed">
                                        <CheckCircle size={14} /> Terminé
                                    </span>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Video Consultation Modal */}
            {activeCallAppointment && (
                <VideoConsultationModal
                    isOpen={videoModalOpen}
                    onClose={() => setVideoModalOpen(false)}
                    appointmentId={activeCallAppointment.id}
                    patientName={activeCallAppointment.patientName}
                    doctorName={doctor?.name || "Médecin"}
                />
            )}
        </div>
    );
};
