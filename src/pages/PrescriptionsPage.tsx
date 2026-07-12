import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { prescriptionService } from '../services/prescriptionService';
import { doctorService } from '../services/doctorService';
import { downloadPrescriptionPdf } from '../utils/pdfGenerator';
import { signatureService } from '../services/signatureService';
import { PrescriptionForm } from '../components/PrescriptionForm';
import type { Prescription } from '../types/prescription';
import type { Doctor } from '../types/doctor';
import {
    FileText,
    Plus,
    Download,
    Trash2,
    Calendar,
    User,
    Search,
    X
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import './PrescriptionsPage.css';

export const PrescriptionsPage = () => {
    const { user } = useAuth();
    const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
    const [doctor, setDoctor] = useState<Doctor | null>(null);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [savedSignature, setSavedSignature] = useState<string | null>(null);

    useEffect(() => {
        if (user?.id) {
            loadData();
        }
    }, [user?.id]);

    const loadData = async () => {
        if (!user?.id) return;

        setLoading(true);
        try {
            const [prescriptionsResult, doctorResult, signatureResult] = await Promise.allSettled([
                prescriptionService.getPrescriptions(user.id),
                doctorService.getDoctorProfile(user.id),
                signatureService.getSignature(user.id)
            ]);

            if (prescriptionsResult.status === 'fulfilled') {
                setPrescriptions(prescriptionsResult.value);
            } else {
                console.error('Error loading prescriptions:', prescriptionsResult.reason);
            }

            if (doctorResult.status === 'fulfilled') {
                setDoctor(doctorResult.value);
            } else {
                console.error('Error loading doctor profile:', doctorResult.reason);
            }

            if (signatureResult.status === 'fulfilled' && signatureResult.value) {
                setSavedSignature(signatureResult.value.signature_data_url);
            } else if (signatureResult.status === 'rejected') {
                console.error('Error loading signature:', signatureResult.reason);
            }
        } catch (error) {
            console.error('Error loading data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadPdf = async (prescription: Prescription) => {
        if (!doctor) return;

        const doctorInfo = {
            name: doctor.name,
            specialty: doctor.specialty,
            city: doctor.city,
            province: doctor.province
        };

        await downloadPrescriptionPdf(
            prescription,
            doctorInfo,
            prescription.signature_url || savedSignature || undefined
        );
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Êtes-vous sûr de vouloir supprimer cette ordonnance ?')) return;

        const success = await prescriptionService.deletePrescription(id);
        if (success) {
            setPrescriptions(prev => prev.filter(p => p.id !== id));
        }
    };

    const handleFormSuccess = (newPrescription: Prescription) => {
        setPrescriptions(prev => [newPrescription, ...prev]);
        setShowForm(false);
        loadData(); // Recharger pour avoir les données jointes
        window.dispatchEvent(new CustomEvent('refresh-dashboard-stats'));
    };

    const filteredPrescriptions = prescriptions.filter(p =>
        p.patient?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.diagnosis?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Stats
    const today = new Date().toDateString();
    const todayCount = prescriptions.filter(p =>
        new Date(p.prescription_date).toDateString() === today
    ).length;
    const thisMonth = new Date().getMonth();
    const monthCount = prescriptions.filter(p =>
        new Date(p.prescription_date).getMonth() === thisMonth
    ).length;

    if (loading) {
        return (
            <div className="prescriptions-page">
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Chargement des ordonnances...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="prescriptions-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-content">
                    <h1>Ordonnances</h1>
                    <p>Gérez vos prescriptions médicales</p>
                </div>
                <button
                    className="new-prescription-btn"
                    onClick={() => setShowForm(true)}
                >
                    <Plus size={20} />
                    Nouvelle Ordonnance
                </button>
            </div>

            {/* Stats */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon total">
                        <FileText size={24} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{prescriptions.length}</span>
                        <span className="stat-label">Total</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon month">
                        <Calendar size={24} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{monthCount}</span>
                        <span className="stat-label">Ce mois</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon today">
                        <FileText size={24} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{todayCount}</span>
                        <span className="stat-label">Aujourd'hui</span>
                    </div>
                </div>
            </div>

            {/* Search */}
            <div className="search-bar">
                <Search size={20} />
                <input
                    type="text"
                    placeholder="Rechercher par patient ou diagnostic..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                    <button
                        className="clear-search"
                        onClick={() => setSearchQuery('')}
                    >
                        <X size={18} />
                    </button>
                )}
            </div>

            {/* Prescriptions List */}
            <div className="prescriptions-list">
                {filteredPrescriptions.length === 0 ? (
                    <div className="empty-state">
                        <FileText size={48} />
                        <h3>Aucune ordonnance</h3>
                        <p>
                            {searchQuery
                                ? 'Aucun résultat pour cette recherche'
                                : 'Créez votre première ordonnance en cliquant sur le bouton ci-dessus'
                            }
                        </p>
                    </div>
                ) : (
                    filteredPrescriptions.map(prescription => (
                        <div key={prescription.id} className="prescription-card">
                            <div className="prescription-header">
                                <div className="patient-info">
                                    <div className="patient-avatar">
                                        <User size={20} />
                                    </div>
                                    <div className="patient-details">
                                        <span className="patient-name">
                                            {prescription.patient?.full_name || 'Patient'}
                                        </span>
                                        <span className="prescription-date">
                                            {format(
                                                new Date(prescription.prescription_date),
                                                'dd MMMM yyyy à HH:mm',
                                                { locale: fr }
                                            )}
                                        </span>
                                    </div>
                                </div>
                                <div className="prescription-actions">
                                    <button
                                        className="action-btn download"
                                        onClick={() => handleDownloadPdf(prescription)}
                                        title="Télécharger PDF"
                                    >
                                        <Download size={18} />
                                    </button>
                                    <button
                                        className="action-btn delete"
                                        onClick={() => handleDelete(prescription.id)}
                                        title="Supprimer"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>

                            {prescription.diagnosis && (
                                <div className="prescription-diagnosis">
                                    <strong>Diagnostic:</strong> {prescription.diagnosis}
                                </div>
                            )}

                            {prescription.items && prescription.items.length > 0 && (
                                <div className="prescription-items">
                                    <strong>Médicaments:</strong>
                                    <ul>
                                        {prescription.items.slice(0, 3).map((item, idx) => (
                                            <li key={idx}>
                                                {item.medication_name} - {item.dosage}
                                            </li>
                                        ))}
                                        {prescription.items.length > 3 && (
                                            <li className="more-items">
                                                +{prescription.items.length - 3} autres
                                            </li>
                                        )}
                                    </ul>
                                </div>
                            )}

                            {prescription.pdf_url && (
                                <a
                                    href={prescription.pdf_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="pdf-link"
                                >
                                    <FileText size={16} />
                                    Voir le PDF sauvegardé
                                </a>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* Modal Form */}
            {showForm && doctor && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <button
                            className="modal-close"
                            onClick={() => setShowForm(false)}
                        >
                            <X size={24} />
                        </button>
                        <PrescriptionForm
                            doctorId={user!.id}
                            doctorInfo={{
                                name: doctor.name,
                                specialty: doctor.specialty,
                                city: doctor.city,
                                province: doctor.province
                            }}
                            onSuccess={handleFormSuccess}
                            onCancel={() => setShowForm(false)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};
