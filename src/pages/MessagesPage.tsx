import { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import { chatService } from '../services/chatService';
import type { Conversation, Message } from '../types/chat';
import { Send, Search, User, MoreVertical, Paperclip, Loader2, MessageSquare, CheckCheck, Check, Image as ImageIcon, FileText, X, Download, ArrowLeft } from 'lucide-react';
import { resolveAvatar } from '../utils/avatarUtils';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import './MessagesPage.css';

const MOBILE_BREAKPOINT = 900;

export const MessagesPage = () => {
    const { user } = useAuth();
    const location = useLocation();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [showAttachMenu, setShowAttachMenu] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [filePreview, setFilePreview] = useState<string | null>(null);
    const [imageModalUrl, setImageModalUrl] = useState<string | null>(null);

    // Mobile state - show chat or list
    const [isMobileView, setIsMobileView] = useState(window.innerWidth < MOBILE_BREAKPOINT);
    const [showChatOnMobile, setShowChatOnMobile] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);

    // Handle window resize
    const checkIsMobile = useCallback(() => {
        const mobile = window.innerWidth < MOBILE_BREAKPOINT;
        setIsMobileView(mobile);
        if (!mobile) {
            setShowChatOnMobile(false); // Reset on desktop
        }
    }, []);

    useEffect(() => {
        checkIsMobile();
        window.addEventListener('resize', checkIsMobile);

        const mediaQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
        const handleMediaChange = (e: MediaQueryListEvent | MediaQueryList) => {
            setIsMobileView(e.matches);
            if (!e.matches) {
                setShowChatOnMobile(false);
            }
        };
        handleMediaChange(mediaQuery);

        if (mediaQuery.addEventListener) {
            mediaQuery.addEventListener('change', handleMediaChange);
        }

        return () => {
            window.removeEventListener('resize', checkIsMobile);
            if (mediaQuery.removeEventListener) {
                mediaQuery.removeEventListener('change', handleMediaChange);
            }
        };
    }, [checkIsMobile]);

    useEffect(() => {
        if (user) {
            loadConversations();
        }
    }, [user]);

    useEffect(() => {
        if (activeConversationId && user) {
            loadMessages(activeConversationId);
        }
    }, [activeConversationId, user]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const loadConversations = async () => {
        if (!user) return;
        try {
            const data = await chatService.getConversations(user.id);
            setConversations(data);
            // On desktop, auto-select first conversation
            if (data.length > 0 && !activeConversationId && !isMobileView) {
                // Check if we have a requested patient from navigation
                const requestedPatientId = location.state?.selectedPatientId;
                if (requestedPatientId) {
                    const found = data.find(c => c.doctor_id === requestedPatientId);
                    if (found) {
                        setActiveConversationId(requestedPatientId);
                    } else {
                        // Optional: Handle case where conversation doesn't exist yet
                        // For now, default to first if not found, or maybe keep null
                        setActiveConversationId(data[0].doctor_id);
                    }
                } else {
                    setActiveConversationId(data[0].doctor_id);
                }
            } else if (data.length > 0 && location.state?.selectedPatientId) {
                // Even if something was active, if we navigated here specifically, switch to it
                const requestedPatientId = location.state?.selectedPatientId;
                const found = data.find(c => c.doctor_id === requestedPatientId);
                if (found) {
                    setActiveConversationId(requestedPatientId);
                }
            }
        } catch (error) {
            console.error('Error loading conversations:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadMessages = async (otherUserId: string) => {
        if (!user) return;
        try {
            const data = await chatService.getMessages(user.id, otherUserId);
            setMessages(data);
            await chatService.markMessagesAsRead(user.id, otherUserId);
            setConversations(prev => prev.map(conv =>
                conv.doctor_id === otherUserId
                    ? { ...conv, unread_count: 0 }
                    : conv
            ));
            const updatedData = await chatService.getMessages(user.id, otherUserId);
            setMessages(updatedData);
            window.dispatchEvent(new CustomEvent('refresh-dashboard-stats'));
            setTimeout(async () => {
                await loadConversations();
            }, 300);
        } catch (error) {
            console.error('Error loading messages:', error);
        }
    };

    // Handle conversation selection
    const handleSelectConversation = (conversationId: string) => {
        setActiveConversationId(conversationId);
        if (isMobileView) {
            setShowChatOnMobile(true);
        }
    };

    // Handle back button on mobile
    const handleBackToList = () => {
        setShowChatOnMobile(false);
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if ((!newMessage.trim() && !selectedFile) || !user || !activeConversationId) return;

        setSending(true);
        try {
            let msg = null;

            if (selectedFile) {
                const publicUrl = await chatService.uploadFile(selectedFile);
                if (publicUrl) {
                    const isImage = selectedFile.type.startsWith('image/');
                    msg = await chatService.sendMessageWithFile(
                        user.id,
                        activeConversationId,
                        newMessage.trim() || (isImage ? '📷 Photo' : `📎 ${selectedFile.name}`),
                        isImage ? 'image' : 'file',
                        publicUrl
                    );
                }
                clearFileSelection();
            } else {
                msg = await chatService.sendMessage(user.id, activeConversationId, newMessage);
            }

            if (msg) {
                setMessages(prev => [...prev, msg]);
                setNewMessage('');
                setConversations(prev => prev.map(c =>
                    c.doctor_id === activeConversationId
                        ? { ...c, last_message: msg.content, last_message_time: msg.created_at }
                        : c
                ).sort((a, b) => new Date(b.last_message_time).getTime() - new Date(a.last_message_time).getTime()));
            }
        } catch (error) {
            console.error('Error sending message:', error);
        } finally {
            setSending(false);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'file') => {
        const file = e.target.files?.[0];
        if (!file) return;

        setSelectedFile(file);
        setShowAttachMenu(false);

        if (type === 'image' && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => setFilePreview(e.target?.result as string);
            reader.readAsDataURL(file);
        } else {
            setFilePreview(null);
        }
    };

    const clearFileSelection = () => {
        setSelectedFile(null);
        setFilePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        if (imageInputRef.current) imageInputRef.current.value = '';
    };

    const getFileName = (filePath: string | undefined) => {
        if (!filePath) return 'Fichier';
        return filePath.split('/').pop() || 'Fichier';
    };

    const activeConversation = conversations.find(c => c.doctor_id === activeConversationId);

    const filteredConversations = conversations.filter(c =>
        c.doctor_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const groupMessagesByDate = (msgs: Message[]) => {
        const groups: { [key: string]: Message[] } = {};
        msgs.forEach(msg => {
            const dateKey = format(new Date(msg.created_at), 'yyyy-MM-dd');
            if (!groups[dateKey]) {
                groups[dateKey] = [];
            }
            groups[dateKey].push(msg);
        });
        return groups;
    };

    const messageGroups = groupMessagesByDate(messages);

    if (loading) {
        return (
            <div className="messages-loading">
                <Loader2 className="spinner-icon" size={32} />
                <p>Chargement...</p>
            </div>
        );
    }

    // Determine what to show based on mobile state
    const showSidebar = !isMobileView || (isMobileView && !showChatOnMobile);
    const showChat = !isMobileView || (isMobileView && showChatOnMobile);

    return (
        <div className={`messages-page ${isMobileView ? 'mobile-view' : ''}`}>
            {/* Header - Same style as Dashboard */}
            <div className="messages-header">
                <div className="header-left">
                    <h1>Messages</h1>
                    <p>Communiquez avec vos patients</p>
                </div>
                <div className="header-right">
                    <div className="messages-count">
                        <MessageSquare size={18} />
                        <span>{conversations.length} conversation{conversations.length > 1 ? 's' : ''}</span>
                    </div>
                </div>
            </div>

            {/* Chat Container */}
            <div className="chat-container">
                {/* Conversations Sidebar */}
                {showSidebar && (
                    <div className={`conversations-sidebar ${isMobileView && showChatOnMobile ? 'hidden' : ''}`}>
                        <div className="sidebar-search">
                            <Search size={18} />
                            <input
                                type="text"
                                placeholder="Rechercher..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>

                        <div className="conversations-list">
                            {filteredConversations.length === 0 ? (
                                <div className="no-conversations">
                                    <MessageSquare size={32} />
                                    <p>Aucune conversation</p>
                                </div>
                            ) : (
                                filteredConversations.map(conv => (
                                    <div
                                        key={conv.doctor_id}
                                        className={`conversation-item ${activeConversationId === conv.doctor_id ? 'active' : ''}`}
                                        onClick={() => handleSelectConversation(conv.doctor_id)}
                                    >
                                        <div className="conversation-avatar">
                                            {conv.doctor_avatar ? (
                                                <img src={resolveAvatar(conv.doctor_avatar) || undefined} alt="" />
                                            ) : (
                                                <div className="avatar-placeholder">
                                                    <User size={20} />
                                                </div>
                                            )}
                                            {conv.unread_count > 0 && <span className="online-dot" />}
                                        </div>
                                        <div className="conversation-info">
                                            <div className="conversation-top">
                                                <h4>{conv.doctor_name}</h4>
                                                <span className="conversation-time">
                                                    {conv.last_message_time ? format(new Date(conv.last_message_time), 'HH:mm') : ''}
                                                </span>
                                            </div>
                                            <p className={conv.unread_count > 0 ? 'unread' : ''}>
                                                {conv.last_message || 'Nouvelle relation'}
                                            </p>
                                        </div>
                                        {conv.unread_count > 0 && (
                                            <span className="unread-badge">{conv.unread_count}</span>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {/* Chat Area */}
                {showChat && (
                    <div className={`chat-area ${isMobileView && !showChatOnMobile ? 'hidden' : ''}`}>
                        {activeConversation ? (
                            <>
                                {/* Chat Header */}
                                <div className="chat-header">
                                    {/* Back button for mobile */}
                                    {isMobileView && (
                                        <button className="chat-back-btn" onClick={handleBackToList}>
                                            <ArrowLeft size={20} />
                                        </button>
                                    )}
                                    <div className="chat-user">
                                        <div className="chat-avatar">
                                            {activeConversation.doctor_avatar ? (
                                                <img src={resolveAvatar(activeConversation.doctor_avatar) || undefined} alt="" />
                                            ) : (
                                                <div className="avatar-placeholder">
                                                    <User size={20} />
                                                </div>
                                            )}
                                        </div>
                                        <div className="chat-user-info">
                                            <h3>{activeConversation.doctor_name}</h3>
                                            <span className="online-status">
                                                <span className="status-dot" />
                                                En ligne
                                            </span>
                                        </div>
                                    </div>
                                    <button className="more-btn">
                                        <MoreVertical size={20} />
                                    </button>
                                </div>

                                {/* Messages */}
                                <div className="chat-messages">
                                    {Object.entries(messageGroups).map(([date, msgs]) => (
                                        <div key={date} className="message-group">
                                            <div className="date-separator">
                                                <span>{format(new Date(date), 'EEEE d MMMM', { locale: fr })}</span>
                                            </div>
                                            {msgs.map(msg => {
                                                const isMe = msg.sender_id === user?.id;
                                                const hasImage = msg.type === 'image' && msg.file_path;
                                                const hasFile = msg.type === 'file' && msg.file_path;

                                                return (
                                                    <div key={msg.id} className={`message-row ${isMe ? 'sent' : 'received'}`}>
                                                        <div className={`message-bubble ${isMe ? 'sent' : 'received'} ${hasImage || hasFile ? 'with-attachment' : ''}`}>
                                                            {hasImage && (
                                                                <div
                                                                    className="message-image"
                                                                    onClick={() => setImageModalUrl(msg.file_path!)}
                                                                >
                                                                    <img src={msg.file_path} alt="Image" />
                                                                    <div className="image-overlay">
                                                                        <ImageIcon size={20} />
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {hasFile && (
                                                                <a
                                                                    href={msg.file_path}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="message-file"
                                                                >
                                                                    <FileText size={24} />
                                                                    <div className="file-info">
                                                                        <span className="file-name">{getFileName(msg.file_path)}</span>
                                                                        <span className="file-action">Télécharger</span>
                                                                    </div>
                                                                    <Download size={18} />
                                                                </a>
                                                            )}

                                                            {msg.content && !msg.content.startsWith('📷') && !msg.content.startsWith('📎') && (
                                                                <p>{msg.content}</p>
                                                            )}

                                                            <div className="message-meta">
                                                                <span className="message-time">
                                                                    {format(new Date(msg.created_at), 'HH:mm')}
                                                                </span>
                                                                {isMe && (
                                                                    msg.is_read ? (
                                                                        <CheckCheck size={14} className="read" />
                                                                    ) : (
                                                                        <Check size={14} />
                                                                    )
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ))}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* File Preview */}
                                {selectedFile && (
                                    <div className="file-preview-bar">
                                        <div className="file-preview-content">
                                            {filePreview ? (
                                                <img src={filePreview} alt="Preview" className="preview-image" />
                                            ) : (
                                                <div className="preview-file">
                                                    <FileText size={24} />
                                                    <span>{selectedFile.name}</span>
                                                </div>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            className="clear-preview-btn"
                                            onClick={clearFileSelection}
                                        >
                                            <X size={18} />
                                        </button>
                                    </div>
                                )}

                                {/* Input Area */}
                                <form className="chat-input" onSubmit={handleSendMessage}>
                                    <input
                                        type="file"
                                        ref={imageInputRef}
                                        accept="image/*"
                                        style={{ display: 'none' }}
                                        onChange={(e) => handleFileSelect(e, 'image')}
                                    />
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        accept=".pdf,.doc,.docx,.xls,.xlsx,.txt"
                                        style={{ display: 'none' }}
                                        onChange={(e) => handleFileSelect(e, 'file')}
                                    />

                                    <div className="attach-container">
                                        <button
                                            type="button"
                                            className="attach-btn"
                                            onClick={() => setShowAttachMenu(!showAttachMenu)}
                                        >
                                            <Paperclip size={20} />
                                        </button>

                                        {showAttachMenu && (
                                            <div className="attach-menu">
                                                <button
                                                    type="button"
                                                    onClick={() => imageInputRef.current?.click()}
                                                >
                                                    <ImageIcon size={18} />
                                                    <span>Photo</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => fileInputRef.current?.click()}
                                                >
                                                    <FileText size={18} />
                                                    <span>Document</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <input
                                        type="text"
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        placeholder={selectedFile ? "Ajouter un message..." : "Écrivez votre message..."}
                                    />
                                    <button
                                        type="submit"
                                        className="send-btn"
                                        disabled={(!newMessage.trim() && !selectedFile) || sending}
                                    >
                                        {sending ? <Loader2 size={20} className="spinner-icon" /> : <Send size={20} />}
                                    </button>
                                </form>
                            </>
                        ) : (
                            <div className="no-chat-selected">
                                <div className="no-chat-icon">
                                    <Send size={40} />
                                </div>
                                <h3>Sélectionnez une conversation</h3>
                                <p>Choisissez une conversation pour commencer à discuter</p>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Image Modal */}
            {imageModalUrl && (
                <div className="image-modal" onClick={() => setImageModalUrl(null)}>
                    <button className="modal-close" onClick={() => setImageModalUrl(null)}>
                        <X size={24} />
                    </button>
                    <img src={imageModalUrl} alt="Full size" onClick={(e) => e.stopPropagation()} />
                    <a
                        href={imageModalUrl}
                        download
                        target="_blank"
                        rel="noopener noreferrer"
                        className="modal-download"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <Download size={20} />
                        <span>Télécharger</span>
                    </a>
                </div>
            )}
        </div>
    );
};
