import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { doctorService } from '../services/doctorService';
import { reviewService } from '../services/reviewService';
import {
    User, Save, Loader2, DollarSign,
    CheckCircle, Star, Calendar, Award, X, Camera, Upload,
    Mail, Lock, Info
} from 'lucide-react';
import './ProfilePage.css';
import { supabase } from '../services/supabaseClient';
import { SPECIALTIES, PROVINCES, getCitiesForProvince } from '../constants/locations';

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

const AVAILABLE_AVATARS = [
    '/avatars/doctor_male_1.png',
    '/avatars/doctor_male_2.png',
    '/avatars/doctor_female_1.png',
];

export const ProfilePage = () => {
    const { user, doctor, refreshSession } = useAuth();
    const [isSaving, setIsSaving] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [ratingStats, setRatingStats] = useState({ averageRating: 0, totalReviews: 0 });
    const [totalConsultations, setTotalConsultations] = useState(0);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        prefixTitle: 'Dr.',
        suffixTitle: '',
        specialty: '',
        bio: '',
        consultationFee: '',
        city: '',
        province: '',
        yearsOfExperience: '',
        phoneNumber: '',
        email: '',
    });

    const [availability, setAvailability] = useState<{
        day: string;
        isAvailable: boolean;
        startTime: string;
        endTime: string;
    }[]>([]);

    // Paramètres de notification (état local pour la démo)
    const [notifications, setNotifications] = useState({
        channels: true,
        appointments: true,
        consultation: true,
        testResult: true,
        loginAlerts: true,
        doNotDisturb: false,
        activityLog: true,
    });

    const [dndTimes, setDndTimes] = useState({ from: '22:00', to: '07:00' });
    const [exportFormat, setExportFormat] = useState('PDF');

    // Charger les statistiques
    useEffect(() => {
        if (user) {
            Promise.all([
                reviewService.getDoctorRatingStats(user.id),
                reviewService.getTotalConsultations(user.id)
            ]).then(([rating, consultations]) => {
                setRatingStats(rating);
                setTotalConsultations(consultations);
            });
        }
    }, [user]);

    // Charger les données du médecin
    useEffect(() => {
        if (doctor) {
            const nameParts = doctor.name?.split(' ') || ['', ''];
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';

            setFormData({
                firstName,
                lastName,
                prefixTitle: 'Dr.',
                suffixTitle: '',
                specialty: doctor.specialty,
                bio: doctor.bio,
                consultationFee: doctor.consultationFee.toString(),
                city: doctor.city || '',
                province: doctor.province || '',
                yearsOfExperience: (doctor.yearsOfExperience || 0).toString(),
                phoneNumber: user?.phone || '',
                email: user?.email || '',
            });

            if (doctor.availability && doctor.availability.length > 0) {
                setAvailability(doctor.availability);
            } else {
                setAvailability(DAYS.map(day => ({
                    day,
                    isAvailable: day !== 'Samedi' && day !== 'Dimanche',
                    startTime: '09:00',
                    endTime: '17:00'
                })));
            }
        }
    }, [doctor, user]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleAvailabilityChange = (index: number, field: string, value: any) => {
        const newAvailability = [...availability];
        newAvailability[index] = { ...newAvailability[index], [field]: value };
        setAvailability(newAvailability);
    };

    const handleAvatarSelect = async (avatarUrl: string) => {
        if (!user || !doctor) return;

        try {
            setIsAvatarModalOpen(false);
            const success = await doctorService.updateProfile(user.id, { avatarUrl });

            if (success) {
                setSuccessMessage("Avatar mis à jour !");
                await refreshSession();
                setTimeout(() => setSuccessMessage(null), 3000);
            }
        } catch (error) {
            console.error("Error selecting avatar:", error);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0 || !user) return;

        const file = e.target.files[0];
        setIsUploading(true);
        setIsAvatarModalOpen(false);

        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `${user.id}-${Math.random()}.${fileExt}`;
            const filePath = `${user.id}/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            await handleAvatarSelect(publicUrl);

        } catch (error) {
            console.error('Error uploading avatar:', error);
            alert('Erreur lors de l\'upload de l\'image.');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !doctor) return;

        setIsSaving(true);
        setSuccessMessage(null);

        try {
            const updates = {
                specialty: formData.specialty,
                bio: formData.bio,
                consultationFee: parseFloat(formData.consultationFee),
                city: formData.city,
                province: formData.province,
                yearsOfExperience: parseInt(formData.yearsOfExperience) || 0,
                availability: availability
            };

            const success = await doctorService.updateProfile(user.id, updates);

            if (success) {
                setSuccessMessage("Profil mis à jour avec succès !");
                await refreshSession();
                setTimeout(() => setSuccessMessage(null), 3000);
            }
        } catch (error) {
            console.error("Error updating profile:", error);
        } finally {
            setIsSaving(false);
        }
    };

    if (!doctor) {
        return (
            <div className="profile-loading">
                <Loader2 className="spinner-icon" size={32} />
                <p>Chargement...</p>
            </div>
        );
    }

    return (
        <div className="profile-page">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden-file-input"
                accept="image/*"
            />

            {/* Toast de succès */}
            {successMessage && (
                <div className="success-toast">
                    <CheckCircle size={18} />
                    {successMessage}
                </div>
            )}

            {/* Grille de statistiques */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon today">
                        <Star size={22} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-value">{ratingStats.averageRating > 0 ? ratingStats.averageRating.toFixed(1) : '-'}</span>
                        <span className="stat-label">Note ({ratingStats.totalReviews} avis)</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon messages">
                        <Calendar size={22} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-value">{totalConsultations}</span>
                        <span className="stat-label">Consultations</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon pending">
                        <DollarSign size={22} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-value">{formData.consultationFee}$</span>
                        <span className="stat-label">Honoraires</span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon completed">
                        <Award size={22} />
                    </div>
                    <div className="stat-content">
                        <span className="stat-value">{formData.yearsOfExperience || 0} ans</span>
                        <span className="stat-label">Expérience</span>
                    </div>
                </div>
            </div>

            {/* Layout 2 colonnes */}
            <form onSubmit={handleSubmit}>
                <div className="profile-columns">
                    {/* Colonne Gauche */}
                    <div className="profile-column">
                        {/* Carte Paramètres du Profil */}
                        <div className="settings-card profile-settings-card">
                            <div className="card-header">
                                <h2>Paramètres du Profil</h2>
                            </div>
                            <div className="card-body">
                                {/* Section Avatar */}
                                <div className="avatar-section">
                                    <div className="profile-avatar-wrapper" onClick={() => setIsAvatarModalOpen(true)}>
                                        <div className={`profile-avatar ${isUploading ? 'uploading' : ''}`}>
                                            {isUploading ? (
                                                <Loader2 className="spinner-icon" size={32} />
                                            ) : doctor?.avatarUrl ? (
                                                <img src={doctor.avatarUrl} alt="Profile" />
                                            ) : (
                                                <User size={40} />
                                            )}
                                        </div>
                                        <div className="avatar-camera-badge">
                                            <Camera size={14} />
                                        </div>
                                    </div>
                                    <button type="button" className="remove-photo-btn">
                                        Supprimer la photo
                                    </button>
                                </div>

                                {/* Champs Nom */}
                                <div className="form-row">
                                    <div className="form-field">
                                        <label>Prénom</label>
                                        <input
                                            type="text"
                                            name="firstName"
                                            value={formData.firstName}
                                            onChange={handleChange}
                                            placeholder="Prénom"
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label>Nom</label>
                                        <input
                                            type="text"
                                            name="lastName"
                                            value={formData.lastName}
                                            onChange={handleChange}
                                            placeholder="Nom de famille"
                                        />
                                    </div>
                                </div>

                                {/* Champs Titre */}
                                <div className="form-row">
                                    <div className="form-field">
                                        <label>Titre (Préfixe)</label>
                                        <input
                                            type="text"
                                            name="prefixTitle"
                                            value={formData.prefixTitle}
                                            onChange={handleChange}
                                            placeholder="Dr."
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label>Titre (Suffixe)</label>
                                        <input
                                            type="text"
                                            name="suffixTitle"
                                            value={formData.suffixTitle}
                                            onChange={handleChange}
                                            placeholder="MD, PhD..."
                                        />
                                    </div>
                                </div>

                                {/* Spécialité */}
                                <div className="form-row single">
                                    <div className="form-field">
                                        <label>Spécialité</label>
                                        <select
                                            name="specialty"
                                            value={formData.specialty}
                                            onChange={handleChange}
                                        >
                                            <option value="">Sélectionner...</option>
                                            {SPECIALTIES.map(s => (
                                                <option key={s.id} value={s.id}>{s.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Numéro de téléphone */}
                                <div className="form-row single">
                                    <div className="form-field">
                                        <label>Numéro de téléphone</label>
                                        <div className="input-with-suffix">
                                            <input
                                                type="tel"
                                                name="phoneNumber"
                                                value={formData.phoneNumber}
                                                onChange={handleChange}
                                                placeholder="+243 XXX XXX XXX"
                                            />
                                            <div className="input-suffix">
                                                <span className="verified-badge">
                                                    <CheckCircle size={14} />
                                                    Vérifié
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Email */}
                                <div className="form-row single">
                                    <div className="form-field">
                                        <label>Adresse email</label>
                                        <div className="input-with-suffix">
                                            <input
                                                type="email"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleChange}
                                                disabled
                                            />
                                            <div className="input-suffix">
                                                <button type="button" className="suffix-btn">
                                                    <Mail size={14} />
                                                    Modifier
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Localisation */}
                                <div className="form-row">
                                    <div className="form-field">
                                        <label>Province</label>
                                        <select
                                            name="province"
                                            value={formData.province}
                                            onChange={(e) => {
                                                const newProvince = e.target.value;
                                                setFormData(prev => ({
                                                    ...prev,
                                                    province: newProvince,
                                                    city: ''
                                                }));
                                            }}
                                        >
                                            <option value="">Sélectionner...</option>
                                            {PROVINCES.map(p => (
                                                <option key={p.id} value={p.id}>{p.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label>Ville</label>
                                        <select
                                            name="city"
                                            value={formData.city}
                                            onChange={handleChange}
                                            disabled={!formData.province}
                                        >
                                            <option value="">{formData.province ? 'Sélectionner...' : 'Choisir province d\'abord'}</option>
                                            {getCitiesForProvince(formData.province).map(c => (
                                                <option key={c.id} value={c.id}>{c.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Honoraires & Expérience */}
                                <div className="form-row">
                                    <div className="form-field">
                                        <label>Honoraires (USD)</label>
                                        <input
                                            type="number"
                                            name="consultationFee"
                                            value={formData.consultationFee}
                                            onChange={handleChange}
                                            placeholder="0"
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label>Années d'expérience</label>
                                        <input
                                            type="number"
                                            name="yearsOfExperience"
                                            value={formData.yearsOfExperience}
                                            onChange={handleChange}
                                            min="0"
                                            max="70"
                                            placeholder="0"
                                        />
                                    </div>
                                </div>

                                {/* Biographie */}
                                <div className="form-row single">
                                    <div className="form-field">
                                        <label>Biographie</label>
                                        <textarea
                                            name="bio"
                                            rows={4}
                                            value={formData.bio}
                                            onChange={handleChange}
                                            placeholder="Décrivez votre parcours et votre expertise..."
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Carte Compte & Sécurité */}
                        <div className="settings-card">
                            <div className="card-header">
                                <h2>Compte & Sécurité</h2>
                            </div>
                            <div className="card-body">
                                <div className="security-item">
                                    <div className="security-item-left">
                                        <span className="security-item-title">Mot de passe</span>
                                    </div>
                                    <button type="button" className="suffix-btn">
                                        <Lock size={14} />
                                        Modifier
                                    </button>
                                </div>

                                <div className="security-item">
                                    <div className="security-item-left">
                                        <span className="security-item-title">Appareils connectés</span>
                                    </div>
                                    <button type="button" className="link-btn">
                                        Voir toutes les sessions
                                    </button>
                                </div>

                                <div className="security-item">
                                    <div className="security-item-left">
                                        <span className="security-item-title">
                                            Authentification à deux facteurs (2FA)
                                            <Info size={14} style={{ color: '#999' }} />
                                        </span>
                                        <span className="security-item-subtitle">Sécurité renforcée via OTP/email</span>
                                    </div>
                                    <label className="toggle-switch">
                                        <input type="checkbox" />
                                        <span className="toggle-slider" />
                                    </label>
                                </div>

                                <div className="security-item">
                                    <div className="security-item-left">
                                        <span className="security-item-title">
                                            Alertes de connexion
                                            <Info size={14} style={{ color: '#999' }} />
                                        </span>
                                        <span className="security-item-subtitle">Notification lors de nouvelles connexions</span>
                                    </div>
                                    <label className="toggle-switch">
                                        <input type="checkbox" checked={notifications.loginAlerts} onChange={(e) => setNotifications(prev => ({ ...prev, loginAlerts: e.target.checked }))} />
                                        <span className="toggle-slider" />
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Colonne Droite */}
                    <div className="profile-column">
                        {/* Carte Horaires de Consultation */}
                        <div className="settings-card">
                            <div className="card-header">
                                <h2>Horaires de Consultation</h2>
                            </div>
                            <div className="card-body">
                                <div className="availability-list">
                                    {availability.map((slot, index) => (
                                        <div key={slot.day} className={`availability-row ${slot.isAvailable ? 'available' : ''}`}>
                                            <span className="day-name">{slot.day}</span>

                                            <label className="toggle-switch">
                                                <input
                                                    type="checkbox"
                                                    checked={slot.isAvailable}
                                                    onChange={(e) => handleAvailabilityChange(index, 'isAvailable', e.target.checked)}
                                                />
                                                <span className="toggle-slider" />
                                            </label>

                                            {slot.isAvailable ? (
                                                <div className="time-range">
                                                    <input
                                                        type="time"
                                                        value={slot.startTime}
                                                        onChange={(e) => handleAvailabilityChange(index, 'startTime', e.target.value)}
                                                    />
                                                    <span className="time-separator">à</span>
                                                    <input
                                                        type="time"
                                                        value={slot.endTime}
                                                        onChange={(e) => handleAvailabilityChange(index, 'endTime', e.target.value)}
                                                    />
                                                </div>
                                            ) : (
                                                <span className="unavailable-text">Indisponible</span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Carte Paramètres de Notification */}
                        <div className="settings-card">
                            <div className="card-header">
                                <h2>Paramètres de Notification</h2>
                            </div>
                            <div className="card-body">
                                <div className="notification-item">
                                    <div className="notification-item-left">
                                        <span className="notification-item-title">
                                            Canaux de notification
                                            <Info size={14} style={{ color: '#999' }} />
                                        </span>
                                        <span className="notification-item-subtitle">Email & SMS</span>
                                    </div>
                                    <label className="toggle-switch">
                                        <input type="checkbox" checked={notifications.channels} onChange={(e) => setNotifications(prev => ({ ...prev, channels: e.target.checked }))} />
                                        <span className="toggle-slider" />
                                    </label>
                                </div>

                                <div className="notification-item">
                                    <div className="notification-item-left">
                                        <span className="notification-item-title">Rendez-vous</span>
                                    </div>
                                    <label className="toggle-switch">
                                        <input type="checkbox" checked={notifications.appointments} onChange={(e) => setNotifications(prev => ({ ...prev, appointments: e.target.checked }))} />
                                        <span className="toggle-slider" />
                                    </label>
                                </div>

                                <div className="notification-item">
                                    <div className="notification-item-left">
                                        <span className="notification-item-title">Consultations</span>
                                    </div>
                                    <label className="toggle-switch">
                                        <input type="checkbox" checked={notifications.consultation} onChange={(e) => setNotifications(prev => ({ ...prev, consultation: e.target.checked }))} />
                                        <span className="toggle-slider" />
                                    </label>
                                </div>

                                <div className="notification-item">
                                    <div className="notification-item-left">
                                        <span className="notification-item-title">Résultats d'examens</span>
                                    </div>
                                    <label className="toggle-switch">
                                        <input type="checkbox" checked={notifications.testResult} onChange={(e) => setNotifications(prev => ({ ...prev, testResult: e.target.checked }))} />
                                        <span className="toggle-slider" />
                                    </label>
                                </div>

                                <div className="notification-item">
                                    <div className="notification-item-left">
                                        <span className="notification-item-title">
                                            Mode Ne pas déranger
                                            <Info size={14} style={{ color: '#999' }} />
                                        </span>
                                        <span className="notification-item-subtitle">Désactiver les notifications pendant certaines heures</span>
                                    </div>
                                    <label className="toggle-switch">
                                        <input type="checkbox" checked={notifications.doNotDisturb} onChange={(e) => setNotifications(prev => ({ ...prev, doNotDisturb: e.target.checked }))} />
                                        <span className="toggle-slider" />
                                    </label>
                                </div>

                                {notifications.doNotDisturb && (
                                    <div className="dnd-times">
                                        <div className="dnd-time-field">
                                            <span>De :</span>
                                            <input
                                                type="time"
                                                value={dndTimes.from}
                                                onChange={(e) => setDndTimes(prev => ({ ...prev, from: e.target.value }))}
                                            />
                                        </div>
                                        <div className="dnd-time-field">
                                            <span>À :</span>
                                            <input
                                                type="time"
                                                value={dndTimes.to}
                                                onChange={(e) => setDndTimes(prev => ({ ...prev, to: e.target.value }))}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Carte Données & Confidentialité */}
                        <div className="settings-card">
                            <div className="card-header">
                                <h2>Données & Confidentialité</h2>
                            </div>
                            <div className="card-body">
                                <div className="notification-item">
                                    <div className="notification-item-left">
                                        <span className="notification-item-title">
                                            Journal d'activité
                                            <Info size={14} style={{ color: '#999' }} />
                                        </span>
                                        <span className="notification-item-subtitle">Suivre les connexions et exports</span>
                                    </div>
                                    <label className="toggle-switch">
                                        <input type="checkbox" checked={notifications.activityLog} onChange={(e) => setNotifications(prev => ({ ...prev, activityLog: e.target.checked }))} />
                                        <span className="toggle-slider" />
                                    </label>
                                </div>

                                <div className="notification-item">
                                    <div className="notification-item-left">
                                        <span className="notification-item-title">
                                            Format d'export des dossiers
                                            <Info size={14} style={{ color: '#999' }} />
                                        </span>
                                        <span className="notification-item-subtitle">Télécharger l'historique des consultations</span>
                                    </div>
                                    <select
                                        className="export-dropdown"
                                        value={exportFormat}
                                        onChange={(e) => setExportFormat(e.target.value)}
                                    >
                                        <option value="PDF">PDF</option>
                                        <option value="CSV">CSV</option>
                                        <option value="JSON">JSON</option>
                                    </select>
                                </div>

                                <div className="notification-item">
                                    <div className="notification-item-left">
                                        <span className="notification-item-title">Politique de confidentialité</span>
                                    </div>
                                    <a href="#" className="privacy-link">Voir les documents légaux</a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="profile-footer">
                    <div className="footer-message">
                        <span className="footer-title">Confirmer pour appliquer les modifications</span>
                        <span className="footer-subtitle">Veuillez vérifier vos informations avant de soumettre</span>
                    </div>
                    <div className="footer-buttons">
                        <button type="button" className="cancel-btn" onClick={() => window.location.reload()}>
                            Annuler
                        </button>
                        <button type="submit" className="save-btn" disabled={isSaving}>
                            {isSaving ? <Loader2 size={18} className="spinner-icon" /> : <Save size={18} />}
                            Enregistrer
                        </button>
                    </div>
                </div>
            </form>

            {/* Modal de sélection d'avatar */}
            {isAvatarModalOpen && (
                <div className="avatar-modal-overlay" onClick={() => setIsAvatarModalOpen(false)}>
                    <div className="avatar-modal-content" onClick={e => e.stopPropagation()}>
                        <div className="avatar-modal-header">
                            <h3>Choisir un avatar</h3>
                            <button className="close-btn" onClick={() => setIsAvatarModalOpen(false)}>
                                <X size={20} />
                            </button>
                        </div>

                        <div className="avatar-section-title">Avatars prédéfinis</div>
                        <div className="avatar-grid">
                            {AVAILABLE_AVATARS.map((avatar, index) => (
                                <div
                                    key={index}
                                    className={`avatar-option ${doctor.avatarUrl === avatar ? 'selected' : ''}`}
                                    onClick={() => handleAvatarSelect(avatar)}
                                >
                                    <img src={avatar} alt={`Avatar ${index + 1}`} />
                                    {doctor.avatarUrl === avatar && (
                                        <div className="avatar-check">
                                            <CheckCircle size={14} />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="avatar-upload-section">
                            <div className="avatar-section-title">Ou importer une photo</div>
                            <button
                                className="upload-btn"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Upload size={18} />
                                Importer depuis mon ordinateur
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
