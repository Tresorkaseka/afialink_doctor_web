
import { MessageSquare, Video, Clock, MoreHorizontal } from 'lucide-react';
import type { Appointment } from '../../types';

interface AppointmentTimelineProps {
    appointments: Appointment[];
    onJoinCall: (id: string) => void;
}

export const AppointmentTimeline = ({ appointments, onJoinCall }: AppointmentTimelineProps) => {
    // Filtrer pour n'afficher que les RDV d'aujourd'hui (pour la démo)
    const today = new Date().toISOString().split('T')[0];
    const todaysAppointments = appointments.filter(apt => apt.scheduled_at.startsWith(today));

    // Si vide, on n'affiche rien ou un message vide
    const displayAppointments = todaysAppointments;

    return (

        <div className="dashboard-card">
            <div className="timeline-header">
                <div>
                    <h3 className="card-title">Agenda du jour</h3>
                    <p className="card-subtitle">
                        {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                </div>
                <div className="timeline-nav">
                    <button>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '20px', height: '20px' }}>
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <span className="current-date" style={{ margin: '0 8px' }}>Aujourd'hui</span>
                    <button>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ width: '20px', height: '20px' }}>
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {displayAppointments.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '32px 0', color: '#94a3b8' }}>
                        <p>Aucun rendez-vous prévu aujourd'hui</p>
                    </div>
                ) : (
                    displayAppointments.map((apt: any) => {
                        const time = new Date(apt.scheduled_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                        // Calcul de l'heure de fin estimée (+30min)
                        const endTime = new Date(new Date(apt.scheduled_at).getTime() + 30 * 60000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

                        const isNow = new Date() >= new Date(apt.scheduled_at) && new Date() <= new Date(new Date(apt.scheduled_at).getTime() + 30 * 60000);

                        return (
                            <div
                                key={apt.id}
                                className={`timeline-item ${isNow ? 'active' : ''}`}
                            >
                                <div className="timeline-time">
                                    <span className="time-start">
                                        {time}
                                    </span>
                                    <span className="time-end">{endTime}</span>
                                </div>

                                <div className="timeline-content">
                                    <div className="timeline-card-header">
                                        <div className="patient-info">
                                            <div style={{ position: 'relative' }}>
                                                {apt.patient?.avatar_url ? (
                                                    <img src={apt.patient.avatar_url} alt="" className="patient-avatar" />
                                                ) : (
                                                    <div className="patient-placeholder">
                                                        {apt.patient?.full_name?.charAt(0) || '?'}
                                                    </div>
                                                )}
                                                {apt.type === 'video' && (
                                                    <div style={{ position: 'absolute', bottom: '-4px', right: '-4px', background: 'white', borderRadius: '50%', padding: '2px' }}>
                                                        <div style={{ background: '#10b981', padding: '4px', borderRadius: '50%', display: 'flex' }}>
                                                            <Video size={10} color="white" />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="appt-details">
                                                <h4>
                                                    {apt.patient?.full_name || 'Patient Inconnu'}
                                                </h4>
                                                <p className="appt-type">
                                                    <Clock size={12} />
                                                    {apt.type === 'video' ? 'Consultation Vidéo' : 'Consultation'}
                                                </p>
                                            </div>
                                        </div>

                                        <button style={{ color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer' }}>
                                            <MoreHorizontal size={20} />
                                        </button>
                                    </div>

                                    {isNow && (
                                        <div className="timeline-actions">
                                            <button
                                                onClick={() => onJoinCall(apt.id)}
                                                className="btn-join"
                                            >
                                                <Video size={14} />
                                                Rejoindre l'appel
                                            </button>
                                            <button className="btn-secondary">
                                                <MessageSquare size={14} />
                                                Message
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    }))}
            </div>
        </div>
    );

};
