import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Menu, X } from 'lucide-react';
import './Layout.css';

const MOBILE_BREAKPOINT = 1024;

export const Layout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const location = useLocation();

    // Check if mobile on mount and resize
    const checkIsMobile = useCallback(() => {
        const mobile = window.innerWidth < MOBILE_BREAKPOINT;
        setIsMobile(mobile);
        if (!mobile) {
            setIsSidebarOpen(false);
        }
    }, []);

    // Initial check + resize listener
    useEffect(() => {
        // Check immediately on mount
        checkIsMobile();

        // Add resize listener
        window.addEventListener('resize', checkIsMobile);

        // Also use matchMedia for more reliable detection
        const mediaQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
        const handleMediaChange = (e: MediaQueryListEvent | MediaQueryList) => {
            setIsMobile(e.matches);
            if (!e.matches) {
                setIsSidebarOpen(false);
            }
        };

        // Initial check with matchMedia
        handleMediaChange(mediaQuery);

        // Listen for changes
        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener('change', handleMediaChange);
        } else {
            // Fallback for older browsers
            mediaQuery.addListener(handleMediaChange);
        }

        return () => {
            window.removeEventListener('resize', checkIsMobile);
            if (mediaQuery.removeEventListener) {
                mediaQuery.removeEventListener('change', handleMediaChange);
            } else {
                mediaQuery.removeListener(handleMediaChange);
            }
        };
    }, [checkIsMobile]);

    // Close sidebar on route change (mobile)
    useEffect(() => {
        if (isMobile) {
            setIsSidebarOpen(false);
        }
    }, [location.pathname, isMobile]);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    return (
        <div className={`layout-container ${isMobile ? 'is-mobile' : 'is-desktop'}`}>
            {/* Mobile Header */}
            {isMobile && (
                <header className="mobile-header">
                    <button
                        className="menu-toggle"
                        onClick={toggleSidebar}
                        aria-label={isSidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                    >
                        {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                    <div className="mobile-logo">
                        <img
                            src="/logo.png"
                            alt="AfiaLink"
                            className="mobile-logo-img"
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                            }}
                        />
                        <span className="mobile-logo-text">AfiaLink</span>
                    </div>
                    <div className="mobile-header-spacer"></div>
                </header>
            )}

            {/* Sidebar Overlay (mobile) */}
            {isMobile && isSidebarOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setIsSidebarOpen(false)}
                    aria-hidden="true"
                />
            )}

            {/* Sidebar Component */}
            <Sidebar
                isOpen={isSidebarOpen}
                isMobile={isMobile}
                onClose={() => setIsSidebarOpen(false)}
            />

            {/* Main Content */}
            <main className={`main-content ${isMobile ? 'mobile' : ''}`}>
                <div className="content-wrapper">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};
