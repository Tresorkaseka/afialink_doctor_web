import { supabaseUrl } from '../services/supabaseClient';

export const resolveAvatar = (url: string | null | undefined) => {
    if (!url) return null;
    if (url.startsWith('http') || url.startsWith('data:')) return url;
    if (url.startsWith('/')) return url;

    // Check if it's a legacy seed avatar filename
    if (url.includes('avatar_') || url.includes('doctor_')) {
        return `/avatars/${url}`;
    }

    // If it's a relative path (e.g. "userId/avatar.jpg"), it's from Supabase Storage 'avatars' bucket
    return `${supabaseUrl}/storage/v1/object/public/avatars/${url}`;
};
