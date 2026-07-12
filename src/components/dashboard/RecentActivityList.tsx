
import { Check, X } from 'lucide-react';

interface RecentActivityListProps {
    pendingAppointments: any[];
    recentPatients: any[];
    onAction: (id: string, action: 'confirm' | 'cancel') => void;
}

export const RecentActivityList = ({ pendingAppointments, recentPatients, onAction }: RecentActivityListProps) => {
    return (
        <div className="activity-section">
            {/* Appointment Request Block */}
            <div className="activity-card">
                <div className="card-header">
                    <h3 className="card-title">Demandes de RDV</h3>
                    <button className="view-all">Voir tout</button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {pendingAppointments.length === 0 ? (
                        <div className="empty-state">
                            Aucune demande en attente
                        </div>
                    ) : (
                        pendingAppointments.map((apt: any) => (
                            <div key={apt.id} className="request-item">
                                <div className="request-info">
                                    {apt.patient?.avatar_url ? (
                                        <img src={apt.patient.avatar_url} alt="" className="patient-avatar" />
                                    ) : (
                                        <div className="patient-placeholder">
                                            {apt.patient?.full_name?.charAt(0)}
                                        </div>
                                    )}
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                        <h4 style={{ fontSize: '14px', fontWeight: 'bold', color: '#1e293b', margin: 0 }}>{apt.patient?.full_name}</h4>
                                        <div className="patient-meta">
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                {apt.patient?.gender === 'Féminin' ? 'Femme' : 'Homme'},
                                                {apt.patient?.date_of_birth ? ` ${new Date().getFullYear() - new Date(apt.patient.date_of_birth.split('/').reverse().join('-')).getFullYear()} ans` : ''}
                                            </span>
                                            <span style={{ color: '#94a3b8', marginTop: '2px' }}>
                                                {new Date(apt.scheduled_at).toLocaleDateString()} • {new Date(apt.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="request-actions">
                                    <button
                                        onClick={() => onAction(apt.id, 'confirm')}
                                        className="btn-icon btn-approve"
                                        title="Accepter"
                                    >
                                        <Check size={16} />
                                    </button>
                                    <button
                                        onClick={() => onAction(apt.id, 'cancel')}
                                        className="btn-icon btn-reject"
                                        title="Refuser"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Recent Patients Block */}
            <div className="activity-card" style={{ flex: 1 }}>
                <div className="card-header">
                    <h3 className="card-title">Patients Récents</h3>
                    <button className="view-all">Voir tout</button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {recentPatients.length === 0 ? (
                        <div className="empty-state">
                            Aucune activité récente
                        </div>
                    ) : (
                        recentPatients.map((patient: any) => (
                            <div key={patient.id} className="recent-patient-item">
                                <div className="request-info">
                                    {patient.avatar_url ? (
                                        <img src={patient.avatar_url} alt="" className="patient-avatar" />
                                    ) : (
                                        <div className="patient-placeholder" style={{ background: '#e0e7ff', color: '#4f46e5' }}>
                                            {patient.full_name?.charAt(0)}
                                        </div>
                                    )}
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                        <h4 className="recent-patient-name">
                                            {patient.full_name}
                                        </h4>
                                        <p className="patient-meta">
                                            {patient.gender === 'Féminin' ? 'Femme' : 'Homme'},
                                            {patient.date_of_birth ? ` ${new Date().getFullYear() - new Date(patient.date_of_birth.split('/').reverse().join('-')).getFullYear()} ans` : ''}
                                        </p>
                                    </div>
                                </div>
                                <div className="recent-time">
                                    <span className="time-text">
                                        {new Date(patient.last_visit).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                    <span className="day-text">
                                        Aujourd'hui
                                    </span>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};
