import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import {
    Loader2,
    Paperclip,
    XCircle,
    FileSearch,
    ChevronUp,
    Library,
    AlertTriangle,
    Baby,
    Pill,
    ShieldAlert
} from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAfiaLinkAPI } from '../hooks/useAfiaLinkAPI';
import { SiriOrb } from '../components/MongagaiSiriOrb';
import './MongagAIPage.css';

const SUGGESTIONS = [
    'Quels diagnostics evoquer devant toux, fievre et amaigrissement ?',
    'Fais-moi un SOAP pour une fievre chez un enfant de 3 ans.',
    'Resume ce dossier anonymise et donne les drapeaux rouges.',
    'Quelles questions de suivi poser apres une consultation ?',
];

const TIER_LABELS: Record<string, string> = {
    tier_1: 'OMS / Ministere',
    tier_2: 'Programmes nationaux',
    tier_3: 'Revues scientifiques',
    tier_4: 'Actualites / Donnees',
};

const MODE_LABELS: Record<string, string> = {
    social: 'Mode social',
    documentary: 'Mode documentaire',
    general_educational: 'Question educative',
    clinical_initial: 'Cas clinique initial',
    clinical_protocolized: 'Cas clinique protocolise',
    patient_document: 'Dossier patient',
};

function getTierDotColor(tier: string): string {
    if (tier === 'tier_1') return 'tier-1';
    if (tier === 'tier_2') return 'tier-2';
    if (tier === 'tier_3') return 'tier-3';
    return 'tier-default';
}

const FLAG_ICONS: Record<string, typeof AlertTriangle> = {
    urgence_vitale: ShieldAlert,
    pediatrie: Baby,
    grossesse: AlertTriangle,
    interactions: Pill,
};

function formatStatus(apiStatus: string): string {
    if (apiStatus === 'online') return 'Système Prêt';
    if (apiStatus === 'offline') return 'Hors-ligne';
    return 'Connexion...';
}

export const MongagAIPage = () => {
    const {
        messages,
        isLoading,
        apiStatus,
        uploadedDocument,
        isUploading,
        sendMessage,
        uploadDocument,
        clearDocument,
        clearConversation,
    } = useAfiaLinkAPI();

    const [draft, setDraft] = useState('');
    const [fileName, setFileName] = useState('');
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const bottomRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [messages, isLoading, uploadedDocument]);

    useEffect(() => {
        if (!fileName) return;
        const timer = window.setTimeout(() => setFileName(''), 3000);
        return () => window.clearTimeout(timer);
    }, [fileName]);

    const statusLabel = useMemo(() => formatStatus(apiStatus), [apiStatus]);

    const handleSuggestion = async (prompt: string) => {
        setDraft('');
        await sendMessage(prompt);
    };

    const handleSend = async () => {
        const content = draft.trim();
        if (!content || isLoading || isUploading) return;
        setDraft('');
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
        await sendMessage(content);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            handleSend();
        }
    };

    const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        try {
            await uploadDocument(file);
            setFileName(file.name);
        } catch {
            // Error managed by hook
        } finally {
            event.target.value = '';
        }
    };

    const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        setDraft(event.target.value);
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
    };

    // Auto-resize on init
    useEffect(() => {
        if (textareaRef.current && draft === '') {
            textareaRef.current.style.height = 'auto';
        }
    }, [draft]);

    return (
        <div className="mongagai-wrapper">
            <div className="chatbot-shell">
                
                <header className="chatbot-header">
                    <div className="header-brand">
                        <div className={`orb-container ${apiStatus === 'online' ? 'pulse-online' : 'grayscale-offline'}`}>
                            <SiriOrb
                                size="48px"
                                colors={{
                                    bg: "transparent",
                                    c1: "#1e40af", // Deep Blue
                                    c2: "#2563eb", // Royal Blue
                                    c3: "#60a5fa", // Luminous Sky
                                }}
                            />
                        </div>
                        <h1 className="chatbot-title">MongagAI</h1>
                    </div>
                    <div className="header-actions">
                        <div className="status-indicator">
                            <span className={`status-dot ${apiStatus}`} />
                            <span className="status-text">{statusLabel}</span>
                        </div>
                        <button className="clear-btn" onClick={clearConversation} title="Vider la conversation">
                            Nouveau Chat
                        </button>
                    </div>
                </header>

                <main className="chatbot-main">
                    <div className="chat-scroll-area">
                        {messages.length === 0 ? (
                            <div className="welcome-container">
                                <SiriOrb 
                                   size="84px"
                                   colors={{ bg: "transparent", c1: "rgba(37, 99, 235, 0.8)", c2: "rgba(59, 130, 246, 0.6)", c3: "rgba(96, 165, 250, 0.8)" }}
                                />
                                <h2 className="welcome-title">Comment puis-je vous aider ?</h2>
                                <p className="welcome-subtitle">
                                    Une intelligence clinique pour assister vos diagnostics et analyser les dossiers médicaux complexes.
                                </p>
                                <div className="suggestion-grid">
                                    {SUGGESTIONS.map((suggestion, i) => (
                                        <button 
                                            key={i} 
                                            className="suggestion-btn" 
                                            onClick={() => handleSuggestion(suggestion)}
                                        >
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="message-list">
                                {messages.map((message, index) => {
                                    const isUser = message.role === 'user';

                                    return (
                                        <div key={`${message.createdAt ?? index}`} className={`message-row ${isUser ? 'user' : 'assistant'}`}>
                                            <div className={`message-bubble ${isUser ? 'user' : 'assistant'}`}>
                                                {!isUser && (
                                                    <div className="msg-header">
                                                        <SiriOrb
                                                            size="18px"
                                                            animationDuration={10}
                                                            colors={{ c1: '#1e40af', c2: '#2563eb', c3: '#60a5fa' }}
                                                        />
                                                        <span>Réponse MongagAI</span>
                                                        {message.latency_s != null && (
                                                            <span className="msg-latency">({message.latency_s.toFixed(1)}s)</span>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Red Flags Pill */}
                                                {!isUser && message.metadata?.red_flags && message.metadata.red_flags.length > 0 && (
                                                    <div className="msg-flags-wrapper">
                                                        {message.metadata.red_flags.map((flag, i) => {
                                                            const Icon = FLAG_ICONS[flag.name] || AlertTriangle;
                                                            return (
                                                                <div key={i} className={`red-flag-alert ${flag.level || 'info'}`}>
                                                                    <Icon size={16} className="flag-icon" />
                                                                    <span>{flag.message}</span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {/* Patient Document Warning */}
                                                {!isUser && message.metadata?.warnings?.length ? (
                                                    <div className="msg-warnings-wrapper">
                                                        {message.metadata.warnings.map((w, i) => (
                                                            <p key={i} className="msg-warning-text">{w}</p>
                                                        ))}
                                                    </div>
                                                ) : null}

                                                <div className="message-content">
                                                    {isUser ? (
                                                        message.content
                                                    ) : (
                                                        <div className="prose-content markdown-body">
                                                            <Markdown remarkPlugins={[remarkGfm]}>
                                                                {message.content}
                                                            </Markdown>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Sources */}
                                                {!isUser && message.sources && message.sources.length > 0 && (
                                                    <div className="msg-sources">
                                                        <div className="sources-title">
                                                            <Library size={14} /> 
                                                            Sources ({message.sources.length})
                                                        </div>
                                                        <div className="sources-chips">
                                                            {message.sources.map((src, i) => (
                                                                <a key={i} href={src.url} target="_blank" rel="noreferrer" className="source-chip">
                                                                    {src.label || src.url}
                                                                </a>
                                                            ))}
                                                        </div>
                                                        <div className="sources-legend">
                                                            {Object.entries(TIER_LABELS).map(([tier, label]) => (
                                                                <span key={tier} className="tier-item">
                                                                    <span className={`tier-dot ${getTierDotColor(tier)}`} />
                                                                    {label}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Meta Info */}
                                                {(message.metadata?.interaction_mode || message.metadata?.question_type) && !isUser && (
                                                    <div className="msg-meta">
                                                        {message.metadata?.interaction_mode && (
                                                            <span className="meta-badge default">
                                                                {MODE_LABELS[message.metadata.interaction_mode] ?? message.metadata.interaction_mode}
                                                            </span>
                                                        )}
                                                        {message.metadata?.question_type && (
                                                            <span className="meta-badge accent">
                                                                {message.metadata.question_type === 'diagnostic' ? 'Question diagnostique'
                                                                 : message.metadata.question_type === 'general' ? 'Question générale'
                                                                 : message.metadata.question_type === 'document_review' ? 'Analyse dossier'
                                                                 : message.metadata.question_type}
                                                            </span>
                                                        )}
                                                        {message.metadata.source_confidence != null && (
                                                            <span className="meta-confidence">
                                                                Confiance: {Math.round(message.metadata.source_confidence * 100)}%
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}

                                {(isLoading || isUploading) && (
                                    <div className="message-row assistant">
                                        <div className="loading-bubble">
                                            <Loader2 size={16} className="spin-icon" />
                                            <span>{isUploading ? 'Traitement du dossier...' : 'Génération en cours...'}</span>
                                        </div>
                                    </div>
                                )}
                                <div ref={bottomRef} className="scroll-anchor" />
                            </div>
                        )}
                    </div>

                    <div className="chatbot-input-area">
                        <div className="input-container-max">
                            {uploadedDocument && (
                                <div className="active-document-pill">
                                    <FileSearch size={14} className="text-blue-400" />
                                    <span className="doc-name">{uploadedDocument.filename}</span>
                                    <button onClick={clearDocument} className="doc-remove-btn" title="Retirer" type="button">
                                        <XCircle size={14} />
                                    </button>
                                </div>
                            )}

                            <div className="chat-input-box">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".pdf,.docx,.png,.jpg,.jpeg"
                                    className="hidden"
                                    onChange={handleFileChange}
                                />
                                <button 
                                    className="attach-btn" 
                                    onClick={() => fileInputRef.current?.click()} 
                                    disabled={isLoading || isUploading}
                                    title="Attacher un document patient"
                                    type="button"
                                >
                                    <Paperclip size={20} />
                                </button>
                                
                                <textarea
                                    ref={textareaRef}
                                    value={draft}
                                    onChange={handleInputChange}
                                    onKeyDown={handleKeyDown}
                                    placeholder={
                                        uploadedDocument 
                                            ? `Posez une question sur le document...` 
                                            : "Décrivez les symptômes, demandez un diagnostic..."
                                    }
                                    rows={1}
                                    disabled={isLoading || isUploading}
                                    className="main-textarea"
                                />

                                <div className="send-actions">
                                    <button 
                                        className="send-btn" 
                                        onClick={handleSend}
                                        disabled={!draft.trim() || isLoading || isUploading}
                                        title="Envoyer la requête"
                                        type="button"
                                    >
                                        <ChevronUp size={20} strokeWidth={3} />
                                    </button>
                                </div>
                            </div>
                            <div className="input-footer">
                                Les réponses de l'IA sont générées à titre indicatif. Ne vous substituez pas à votre jugement clinique.
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
};
