import { useEffect, useState, useRef, type FC } from 'react';
import ReactDOM from 'react-dom';
import { X, Loader2 } from 'lucide-react';
import { appointmentService } from '../services/appointmentService';

interface VideoConsultationModalProps {
    isOpen: boolean;
    onClose: () => void;
    appointmentId: string;
    patientName: string;
    doctorName: string;
}

export const VideoConsultationModal: FC<VideoConsultationModalProps> = ({
    isOpen,
    onClose,
    appointmentId,
    patientName,
    doctorName
}) => {
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const jitsiContainerRef = useRef<HTMLDivElement>(null);
    const jitsiApiRef = useRef<any>(null);

    // Fetch or create room on open
    useEffect(() => {
        if (isOpen && appointmentId) {
            initializeCall();
        }

        // Cleanup on unmount or close
        return () => {
            if (jitsiApiRef.current) {
                jitsiApiRef.current.dispose();
                jitsiApiRef.current = null;
            }
        };
    }, [isOpen, appointmentId]);

    const initializeCall = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const result = await appointmentService.initializeVideoCall(appointmentId);

            if (result && result.roomUrl) {
                startJitsi(result.roomUrl);
            } else {
                setError("Impossible de créer la salle de consultation.");
            }
        } catch (err) {
            console.error(err);
            setError("Erreur de connexion au service vidéo.");
        } finally {
            setIsLoading(false);
        }
    };

    const startJitsi = (url: string) => {
        // Extract room name from URL (Jitsi API needs room name, not full URL usually, but strictly speaking it takes domain and roomName)
        // However, standard Jitsi Meet External API takes 'roomName'
        // If the URL is https://meet.jit.si/MyRoom, roomName is MyRoom.

        const domain = 'meet.jit.si';
        // Extract room name from URL returned by Edge Function (e.g., https://meet.jit.si/AfiaLinkXYZ123)
        const roomName = url.split('/').pop() || `AfiaLink-${appointmentId}-${Date.now()}`;

        // Load Jitsi script if not already loaded
        if (!window.JitsiMeetExternalAPI) {
            const script = document.createElement('script');
            script.src = 'https://meet.jit.si/external_api.js';
            script.async = true;
            script.onload = () => initJitsiApi(domain, roomName);
            document.body.appendChild(script);
        } else {
            initJitsiApi(domain, roomName);
        }
    };

    // Add type definition for window.JitsiMeetExternalAPI locally
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const initJitsiApi = (domain: string, roomName: string) => {
        if (!jitsiContainerRef.current) return;

        // Clean previous instance
        if (jitsiApiRef.current) {
            jitsiApiRef.current.dispose();
        }

        const options = {
            roomName: roomName,
            width: '100%',
            height: '100%',
            parentNode: jitsiContainerRef.current,
            userInfo: {
                displayName: doctorName
            },
            configOverwrite: {
                startWithAudioMuted: false,
                startWithVideoMuted: false,
                prejoinPageEnabled: false,
                disableDeepLinking: true,
            },
            interfaceConfigOverwrite: {
                TOOLBAR_BUTTONS: [
                    'microphone', 'camera', 'closedcaptions', 'desktop', 'fullscreen',
                    'fodeviceselection', 'hangup', 'profile', 'chat', 'recording',
                    'livestreaming', 'etherpad', 'sharedvideo', 'settings', 'raisehand',
                    'videoquality', 'filmstrip', 'invite', 'feedback', 'stats', 'shortcuts',
                    'tileview', 'videobackgroundblur', 'download', 'help', 'mute-everyone',
                    'security'
                ],
                SHOW_JITSI_WATERMARK: false,
            },
        };

        // @ts-ignore
        const api = new window.JitsiMeetExternalAPI(domain, options);
        jitsiApiRef.current = api;

        api.addEventListeners({
            readyToClose: handleEndCall
        });
    };

    const handleEndCall = async () => {
        // Close modal UI first
        onClose();

        // Notify backend
        if (appointmentId) {
            await appointmentService.endVideoCall(appointmentId);
        }

        // Cleanup Jitsi
        if (jitsiApiRef.current) {
            jitsiApiRef.current.dispose();
            jitsiApiRef.current = null;
        }
    };

    if (!isOpen) return null;

    return ReactDOM.createPortal(
        <div className="fixed inset-0 z-[9999] flex flex-col bg-black">
            {/* Header */}
            <div className="bg-surface-dark px-6 py-4 flex justify-between items-center border-b border-border z-10 shrink-0 h-[65px]">
                <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <h2 className="text-white font-semibold text-lg">Consultation: {patientName}</h2>
                    <span className="bg-primary/20 text-primary-light px-2 py-0.5 rounded text-xs">En cours</span>
                </div>
                <button onClick={handleEndCall} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white">
                    <X size={24} />
                </button>
            </div>

            {/* Main Content */}
            <div className="relative w-full bg-black min-h-0 flex-1" style={{ height: 'calc(100vh - 65px)' }}>
                {isLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white z-10">
                        <Loader2 size={48} className="animate-spin text-primary mb-4" />
                        <p className="text-lg">Création de la salle sécurisée...</p>
                    </div>
                )}

                {error && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white z-10">
                        <div className="bg-red-500/10 p-6 rounded-xl border border-red-500/50 text-center max-w-md">
                            <p className="text-red-400 text-lg mb-4">{error}</p>
                            <button
                                onClick={onClose}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                            >
                                Fermer
                            </button>
                        </div>
                    </div>
                )}

                <div ref={jitsiContainerRef} className="w-full h-full" />
            </div>
        </div>,
        document.body
    );
};

// Declare global types
declare global {
    interface Window {
        JitsiMeetExternalAPI: any;
    }
}
