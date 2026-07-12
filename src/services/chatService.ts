import { supabase } from './supabaseClient';
import type { Message, Conversation } from '../types/chat';

export const chatService = {
    /**
     * Get list of conversations for a doctor
     */
    getConversations: async (doctorId: string): Promise<Conversation[]> => {
        try {
            // 1. Get linked patients
            const { data: links, error: linksError } = await supabase
                .from('patient_doctor_links')
                .select(`
                    patient_id,
                    patient:patient_id (
                        full_name,
                        avatar_url
                    )
                `)
                .eq('doctor_id', doctorId)
                .eq('is_active', true);

            if (linksError) throw linksError;

            const conversations: Conversation[] = [];

            // 2. For each patient, find last message and unread count
            for (const link of links as any[]) {
                // Ensure we get the patient object correctly
                const patientData = link.patient;
                const patientName = patientData?.full_name || 'Patient';
                const patientAvatar = patientData?.avatar_url;

                // Last message
                const { data: msgs } = await supabase
                    .from('messages')
                    .select('content, created_at, is_read, sender_id')
                    .or(`and(sender_id.eq.${doctorId},receiver_id.eq.${link.patient_id}),and(sender_id.eq.${link.patient_id},receiver_id.eq.${doctorId})`)
                    .order('created_at', { ascending: false })
                    .limit(1);

                const lastMsg = msgs && msgs.length > 0 ? msgs[0] : null;

                // Unread count
                const { count } = await supabase
                    .from('messages')
                    .select('id', { count: 'exact', head: true })
                    .eq('sender_id', link.patient_id)
                    .eq('receiver_id', doctorId)
                    .eq('is_read', false);

                const conversation: Conversation = {
                    doctor_id: link.patient_id,
                    doctor_name: patientName,
                    doctor_avatar: patientAvatar,
                    last_message: lastMsg ? lastMsg.content : 'Nouvelle relation',
                    last_message_time: lastMsg ? lastMsg.created_at : null,
                    unread_count: count || 0,
                };

                conversations.push(conversation);
            }

            // Sort by last message time
            return conversations.sort((a, b) => {
                if (!a.last_message_time) return 1;
                if (!b.last_message_time) return -1;
                return new Date(b.last_message_time).getTime() - new Date(a.last_message_time).getTime();
            });

        } catch (error) {
            console.error('Error fetching conversations:', error);
            return [];
        }
    },

    /**
     * Get messages for a specific conversation
     */
    getMessages: async (currentUserId: string, otherUserId: string): Promise<Message[]> => {
        try {
            const { data, error } = await supabase
                .from('messages')
                .select('*')
                .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${currentUserId})`)
                .order('created_at', { ascending: true }); // Oldest first for chat window ? usually we want oldest at top.

            if (error) throw error;
            return data as Message[];
        } catch (error) {
            console.error('Error fetching messages:', error);
            return [];
        }
    },

    /**
     * Send a message
     */
    sendMessage: async (senderId: string, receiverId: string, content: string): Promise<Message | null> => {
        try {
            const { data, error } = await supabase
                .from('messages')
                .insert({
                    sender_id: senderId,
                    receiver_id: receiverId,
                    content: content,
                    type: 'text',
                    is_read: false
                })
                .select()
                .single();

            if (error) throw error;
            return data as Message;
        } catch (error) {
            console.error('Error sending message:', error);
            return null;
        }
    },

    /**
     * Get total unread messages count for the doctor
     */
    getTotalUnreadCount: async (doctorId: string): Promise<number> => {
        try {
            const { count, error } = await supabase
                .from('messages')
                .select('id', { count: 'exact', head: true })
                .eq('receiver_id', doctorId)
                .eq('is_read', false);

            if (error) throw error;
            return count || 0;
        } catch (error) {
            console.error('Error fetching unread count:', error);
            return 0;
        }
    },

    /**
     * Upload a file to Supabase Storage
     */
    uploadFile: async (file: File): Promise<string | null> => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Not authenticated');

            const ext = file.name.split('.').pop()?.toLowerCase() || 'bin';
            const fileName = `${user.id}/${Date.now()}.${ext}`;

            const { error } = await supabase.storage
                .from('chat-attachments')
                .upload(fileName, file, {
                    contentType: file.type,
                    cacheControl: '3600',
                });

            if (error) {
                console.error('Error uploading file:', error);
                return null;
            }

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('chat-attachments')
                .getPublicUrl(fileName);

            return publicUrl;
        } catch (error) {
            console.error('Upload exception:', error);
            return null;
        }
    },

    /**
     * Send a message with file attachment
     */
    sendMessageWithFile: async (
        senderId: string,
        receiverId: string,
        content: string,
        type: 'image' | 'file',
        filePath: string
    ): Promise<Message | null> => {
        try {
            const { data, error } = await supabase
                .from('messages')
                .insert({
                    sender_id: senderId,
                    receiver_id: receiverId,
                    content: content,
                    type: type,
                    file_path: filePath,
                    is_read: false
                })
                .select()
                .single();

            if (error) throw error;
            return data as Message;
        } catch (error) {
            console.error('Error sending message with file:', error);
            return null;
        }
    },

    /**
     * Mark messages as read (messages sent by other user to current user)
     */
    markMessagesAsRead: async (currentUserId: string, otherUserId: string): Promise<void> => {
        try {
            const { error } = await supabase
                .from('messages')
                .update({ is_read: true })
                .eq('sender_id', otherUserId)
                .eq('receiver_id', currentUserId)
                .eq('is_read', false);

            if (error) throw error;
        } catch (error) {
            console.error('Error marking messages as read:', error);
        }
    }
};
