import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useDashboardStats } from '../hooks/useDashboardStats';
import {
    LayoutDashboard,
    Calendar,
    MessageSquare,
    FileText,
    User,
    LogOut,
    Search,
    X,
    Bot
} from 'lucide-react';
import { resolveAvatar } from '../utils/avatarUtils';
import './Sidebar.css';

interface SidebarProps {
    isOpen?: boolean;
    isMobile?: boolean;
    onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
    isOpen = true,
    isMobile = false,
    onClose
}) => {
    const { doctor, signOut } = useAuth();
    const { stats } = useDashboardStats();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await signOut();
        navigate('/');
    };

    const handleNavClick = () => {
        if (isMobile && onClose) {
            onClose();
        }
    };

    const sidebarClasses = [
        'sidebar',
        isMobile ? 'mobile' : '',
        isMobile && isOpen ? 'open' : '',
        isMobile && !isOpen ? 'closed' : ''
    ].filter(Boolean).join(' ');

    return (
        <aside className={sidebarClasses}>
            {/* Close Button (Mobile Only) */}
            {isMobile && (
                <button className="sidebar-close" onClick={onClose} aria-label="Fermer le menu">
                    <X size={24} />
                </button>
            )}

            {/* Doctor Profile - Top */}
            <div className="sidebar-profile">
                <div className="profile-avatar">
                    {resolveAvatar(doctor?.avatarUrl) ? (
                        <img src={resolveAvatar(doctor?.avatarUrl)!} alt={doctor?.name} />
                    ) : (
                        <span>{doctor?.name?.charAt(0) || 'D'}</span>
                    )}
                </div>
                <div className="profile-info">
                    <span className="profile-name">{doctor?.name || 'Docteur'}</span>
                    <span className="profile-specialty">{doctor?.specialty || 'Médecin'}</span>
                </div>
            </div>

            {/* Search */}
            <div className="sidebar-search">
                <div className="sidebar-search-wrapper">
                    <Search size={16} className="search-icon" />
                    <input type="text" placeholder="Rechercher patient..." />
                </div>
            </div>

            {/* Clinical Section */}
            <div className="nav-section">
                <span className="nav-section-label">CLINIQUE</span>
                <nav className="sidebar-nav">
                    <NavLink
                        to="/dashboard"
                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                        onClick={handleNavClick}
                    >
                        <LayoutDashboard size={20} />
                        <span>Tableau de bord</span>
                    </NavLink>
                    <NavLink
                        to="/appointments"
                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                        onClick={handleNavClick}
                    >
                        <Calendar size={20} />
                        <span>Rendez-vous</span>
                        {stats.pendingAppointments > 0 && (
                            <span className="nav-badge">{stats.pendingAppointments}</span>
                        )}
                    </NavLink>
                    <NavLink
                        to="/messages"
                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                        onClick={handleNavClick}
                    >
                        <MessageSquare size={20} />
                        <span>Messages</span>
                        {stats.unreadMessages > 0 && (
                            <span className="nav-badge">{stats.unreadMessages}</span>
                        )}
                    </NavLink>
                    <NavLink
                        to="/prescriptions"
                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                        onClick={handleNavClick}
                    >
                        <FileText size={20} />
                        <span>Ordonnances</span>
                    </NavLink>
                </nav>
            </div>

            {/* IA Section */}
            <div className="nav-section">
                <span className="nav-section-label">INTELLIGENCE</span>
                <nav className="sidebar-nav">
                    <NavLink
                        to="/mongagai"
                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                        onClick={handleNavClick}
                    >
                        <Bot size={20} />
                        <span>MongagAI</span>
                    </NavLink>
                </nav>
            </div>

            {/* System Section */}
            <div className="nav-section">
                <span className="nav-section-label">SYSTÈME</span>
                <nav className="sidebar-nav">
                    <NavLink
                        to="/profile"
                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                        onClick={handleNavClick}
                    >
                        <User size={20} />
                        <span>Mon Profil</span>
                    </NavLink>
                </nav>
            </div>

            {/* Spacer */}
            <div className="sidebar-spacer"></div>

            {/* Logout */}
            <button className="logout-button" onClick={handleLogout}>
                <LogOut size={18} />
                <span>Déconnexion</span>
            </button>
        </aside>
    );
};
