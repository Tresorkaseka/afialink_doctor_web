import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, Loader2, AlertCircle, User, Stethoscope } from 'lucide-react';
import './LoginPage.css';
// Import assets
import bg1 from '../assets/login-bg-modern-1.png';
import bg2 from '../assets/login-bg-modern-2.png';
import bg3 from '../assets/login-bg-modern-3.png';

export const LoginPage = () => {
    const [isRegistering, setIsRegistering] = useState(false);
    const [isCompletingProfile, setIsCompletingProfile] = useState(false); // New state for recovery
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [specialty, setSpecialty] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showForgotPassword, setShowForgotPassword] = useState(false);
    const [resetEmailSent, setResetEmailSent] = useState(false);
    const navigate = useNavigate();
    const { refreshSession } = useAuth();

    // Background Image Slideshow Logic
    const [currentBgIndex, setCurrentBgIndex] = useState(0);
    const bgImages = [bg1, bg2, bg3];

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentBgIndex((prev) => (prev + 1) % bgImages.length);
        }, 6000); // Change image every 6 seconds
        return () => clearInterval(timer);
    }, []);

    const handleAuth = async (e: FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (isCompletingProfile) {
                // RECOVERY FLOW: Insert missing details for logged in user
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) throw new Error("Session perdue. Veuillez vous reconnecter.");

                // 1. Mettre à jour le profil pour s'assurer que role='doctor' et full_name sont corrects
                const { error: profileError } = await supabase
                    .from('profiles')
                    .update({
                        role: 'doctor',
                        full_name: fullName || user.user_metadata?.full_name || 'Docteur',
                        email: user.email || email,
                    })
                    .eq('id', user.id);

                if (profileError) {
                    console.error('Error updating profile:', profileError);
                    // Ne pas bloquer, mais logger l'erreur
                }

                // 2. Créer doctor_details
                const { error: doctorError } = await supabase
                    .from('doctor_details')
                    .insert({
                        doctor_id: user.id,
                        speciality: specialty,
                        bio: 'Nouveau médecin AfiaLink',
                        consultation_fee: 20,
                        is_verified: true,
                        city: 'Kinshasa',
                        province: 'Kinshasa'
                    });

                if (doctorError) throw doctorError;

                // Also update full_name in auth metadata if needed
                if (fullName) {
                    await supabase.auth.updateUser({ data: { full_name: fullName } });
                }

                // Refresh context to load doctor details
                await refreshSession();

                navigate('/dashboard');
                return;
            }

            if (isRegistering) {
                // REGISTER FLOW
                const { data: authData, error: authError } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            full_name: fullName,
                            role: 'doctor', // Important: spécifier le rôle
                        },
                    },
                });

                if (authError) throw authError;
                if (!authData.user) throw new Error('Registration failed');

                // Attendre un peu pour que le trigger crée le profil
                await new Promise(resolve => setTimeout(resolve, 1000));

                // 1. Mettre à jour le profil pour s'assurer que role='doctor' et full_name sont corrects
                // Note: avatar_url sera défini plus tard depuis ProfilePage
                const { error: profileError } = await supabase
                    .from('profiles')
                    .update({
                        role: 'doctor',
                        full_name: fullName,
                        email: email,
                    })
                    .eq('id', authData.user.id);

                if (profileError) {
                    console.error('Error updating profile:', profileError);
                    // Ne pas bloquer, mais logger l'erreur
                }

                // 2. Créer doctor_details
                const { error: doctorError } = await supabase
                    .from('doctor_details')
                    .insert({
                        doctor_id: authData.user.id,
                        speciality: specialty,
                        bio: 'Nouveau médecin AfiaLink',
                        consultation_fee: 20, // Default
                        is_verified: true, // Auto-verify for dev/demo purposes
                        city: 'Kinshasa',
                        province: 'Kinshasa'
                    });

                if (doctorError) {
                    console.error('Error creating doctor details:', doctorError);
                    throw new Error('Failed to create doctor profile: ' + doctorError.message);
                }

                await refreshSession();
                navigate('/dashboard');

            } else {
                // LOGIN FLOW
                const { data, error } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                });

                if (error) throw error;

                if (data.user) {
                    // Verify if user is a doctor
                    const { data: doctorData, error: doctorError } = await supabase
                        .from('doctor_details')
                        .select('id')
                        .eq('doctor_id', data.user.id)
                        .single();

                    if (!doctorData) {
                        // PARTIAL REGISTRATION DETECTED
                        // Do NOT sign out. Let them finish setup.
                        setIsCompletingProfile(true);
                        setError("Profil incomplet. Veuillez renseigner ces informations pour finaliser votre compte.");
                        setLoading(false);
                        return;
                    }

                    if (doctorError) throw doctorError;

                    navigate('/dashboard');
                }
            }
        } catch (err: any) {
            console.error('Auth error:', err);
            // Nice error message for "User already registered"
            if (err.message?.includes('already registered')) {
                setError("Cet email est déjà enregistré. Veuillez passer en mode 'Connexion'.");
            } else {
                setError(err.message || 'Une erreur est survenue');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page-split">
            {/* LEFT SIDE: Visual Slideshow */}
            <div className="login-visual-section">
                {bgImages.map((img, index) => (
                    <div
                        key={index}
                        className={`visual-slide ${index === currentBgIndex ? 'active' : ''}`}
                    >
                        <img src={img} alt="Medical Scene" />
                        <div className="visual-overlay">
                            <div className="visual-content">
                                <h2>La médecine moderne à votre portée</h2>
                                <p>Rejoignez la plus grande communauté de professionnels de santé en RDC.</p>
                            </div>
                        </div>
                    </div>
                ))}
                {/* Dots Indicators */}
                <div className="slide-indicators">
                    {bgImages.map((_, index) => (
                        <div
                            key={index}
                            className={`indicator ${index === currentBgIndex ? 'active' : ''}`}
                            onClick={() => setCurrentBgIndex(index)}
                        />
                    ))}
                </div>
            </div>

            {/* RIGHT SIDE: Form */}
            <div className="login-form-section">
                <div className="form-container-inner">
                    <div className="form-header-modern">
                        <div className="logo-area">
                            <img src="/logo.jpg" alt="AfiaLink Logo" className="logo-img" />
                            <span className="brand-text">AfiaLink Pro</span>
                        </div>
                        <h1>{isCompletingProfile ? 'Finaliser le profil' : (isRegistering ? 'Créer un compte' : 'Bon retour !')}</h1>
                        <p className="subtitle">
                            {isCompletingProfile
                                ? 'Veuillez compléter vos informations'
                                : (isRegistering ? 'Remplissez vos informations pour commencer' : 'Veuillez entrer vos identifiants pour continuer')}
                        </p>
                    </div>

                    {error && (
                        <div className="modern-alert error">
                            <AlertCircle size={18} />
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleAuth} className="modern-form">
                        {(isRegistering || isCompletingProfile) && (
                            <>
                                <div className="input-group-modern">
                                    <label>Nom complet</label>
                                    <div className="input-wrapper">
                                        <User size={18} className="field-icon" />
                                        <input
                                            type="text"
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            placeholder="Ex: Dr. Kabuya"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="input-group-modern">
                                    <label>Spécialité</label>
                                    <div className="input-wrapper">
                                        <Stethoscope size={18} className="field-icon" />
                                        <input
                                            type="text"
                                            value={specialty}
                                            onChange={(e) => setSpecialty(e.target.value)}
                                            placeholder="Ex: Cardiologue"
                                            required
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        {!isCompletingProfile && (
                            <>
                                <div className="input-group-modern">
                                    <label>Email</label>
                                    <div className="input-wrapper">
                                        <Mail size={18} className="field-icon" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="Ex: docteur@afialink.com"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="input-group-modern">
                                    <label>Mot de passe</label>
                                    <div className="input-wrapper">
                                        <Lock size={18} className="field-icon" />
                                        <input
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Entrez votre mot de passe"
                                            required
                                        />
                                    </div>
                                    {!isRegistering && (
                                        <div className="forgot-pass">
                                            <button
                                                type="button"
                                                onClick={() => setShowForgotPassword(true)}
                                                className="link-btn"
                                                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--primary)', textDecoration: 'underline' }}
                                            >
                                                Mot de passe oublié ?
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary-modern"
                        >
                            {loading ? <Loader2 size={20} className="animate-spin" /> : (
                                isCompletingProfile ? "Finaliser" : (isRegistering ? "S'inscrire" : "Se connecter")
                            )}
                        </button>
                    </form>

                    {!isCompletingProfile && (
                        <div className="form-footer-modern">
                            <p>
                                {isRegistering ? "Vous avez déjà un compte ?" : "Vous n'avez pas de compte ?"}
                                <button
                                    onClick={() => {
                                        setIsRegistering(!isRegistering);
                                        setError(null);
                                    }}
                                    className="link-btn"
                                >
                                    {isRegistering ? "Se connecter" : "S'inscrire"}
                                </button>
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Forgot Password Modal */}
            {showForgotPassword && (
                <div className="modal-overlay" onClick={() => !resetEmailSent && setShowForgotPassword(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>Mot de passe oublié</h2>
                            {!resetEmailSent && (
                                <button onClick={() => setShowForgotPassword(false)} className="modal-close">×</button>
                            )}
                        </div>
                        {!resetEmailSent ? (
                            <>
                                <p className="modal-description">
                                    Entrez votre adresse email et nous vous enverrons un lien pour réinitialiser votre mot de passe.
                                </p>
                                <form
                                    onSubmit={async (e) => {
                                        e.preventDefault();
                                        if (!email.trim()) {
                                            setError('Veuillez entrer votre adresse email');
                                            return;
                                        }
                                        setLoading(true);
                                        setError(null);
                                        try {
                                            const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
                                                redirectTo: `${window.location.origin}/reset-password`,
                                            });
                                            if (resetError) throw resetError;
                                            setResetEmailSent(true);
                                        } catch (err: any) {
                                            setError(err.message || 'Une erreur est survenue');
                                        } finally {
                                            setLoading(false);
                                        }
                                    }}
                                >
                                    <div className="input-group-modern">
                                        <label>Email</label>
                                        <div className="input-wrapper">
                                            <Mail size={18} className="field-icon" />
                                            <input
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                placeholder="Ex: docteur@afialink.com"
                                                required
                                            />
                                        </div>
                                    </div>
                                    {error && (
                                        <div className="modern-alert error">
                                            <AlertCircle size={18} />
                                            <span>{error}</span>
                                        </div>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="btn-primary-modern"
                                    >
                                        {loading ? <Loader2 size={20} className="animate-spin" /> : 'Envoyer'}
                                    </button>
                                </form>
                            </>
                        ) : (
                            <div className="modal-success">
                                <div className="success-icon">✓</div>
                                <h3>Email envoyé !</h3>
                                <p>
                                    Un lien de réinitialisation a été envoyé à <strong>{email}</strong>.
                                    Veuillez vérifier votre boîte de réception.
                                </p>
                                <button
                                    onClick={() => {
                                        setShowForgotPassword(false);
                                        setResetEmailSent(false);
                                        setEmail('');
                                    }}
                                    className="btn-primary-modern"
                                >
                                    Fermer
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
