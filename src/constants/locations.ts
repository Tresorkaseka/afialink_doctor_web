/**
 * Predefined lists for doctor profile fields.
 * These MUST match the values in the patient mobile app (DoctorsScreen.tsx)
 * to ensure filtering works correctly.
 */

export const SPECIALTIES = [
    { id: 'Généraliste', label: 'Généraliste' },
    { id: 'Dentiste', label: 'Dentiste' },
    { id: 'Cardiologue', label: 'Cardiologue' },
    { id: 'Pédiatre', label: 'Pédiatre' },
    { id: 'Dermatologue', label: 'Dermatologue' },
    { id: 'Gynécologue', label: 'Gynécologue' },
    { id: 'Neurologue', label: 'Neurologue' },
    { id: 'Ophtalmologue', label: 'Ophtalmologue' },
    { id: 'ORL', label: 'ORL' },
    { id: 'Psychiatre', label: 'Psychiatre' },
    { id: 'Radiologue', label: 'Radiologue' },
    { id: 'Chirurgien', label: 'Chirurgien' },
];

export const PROVINCES = [
    { id: 'Kinshasa', label: 'Kinshasa' },
    { id: 'Haut-Katanga', label: 'Haut-Katanga' },
    { id: 'Kongo Central', label: 'Kongo Central' },
    { id: 'Nord-Kivu', label: 'Nord-Kivu' },
    { id: 'Sud-Kivu', label: 'Sud-Kivu' },
    { id: 'Lualaba', label: 'Lualaba' },
    { id: 'Haut-Lomami', label: 'Haut-Lomami' },
    { id: 'Kasaï', label: 'Kasaï' },
    { id: 'Kasaï-Central', label: 'Kasaï-Central' },
    { id: 'Kasaï-Oriental', label: 'Kasaï-Oriental' },
    { id: 'Équateur', label: 'Équateur' },
    { id: 'Tshopo', label: 'Tshopo' },
    { id: 'Ituri', label: 'Ituri' },
];

export const CITIES: Record<string, { id: string; label: string }[]> = {
    'Kinshasa': [
        { id: 'Gombe', label: 'Gombe' },
        { id: 'Ngaliema', label: 'Ngaliema' },
        { id: 'Limete', label: 'Limete' },
        { id: 'Kintambo', label: 'Kintambo' },
        { id: 'Lingwala', label: 'Lingwala' },
        { id: 'Bandalungwa', label: 'Bandalungwa' },
        { id: 'Barumbu', label: 'Barumbu' },
        { id: 'Kalamu', label: 'Kalamu' },
        { id: 'Kinshasa', label: 'Kinshasa (Centre)' },
    ],
    'Haut-Katanga': [
        { id: 'Lubumbashi', label: 'Lubumbashi' },
        { id: 'Likasi', label: 'Likasi' },
        { id: 'Kipushi', label: 'Kipushi' },
        { id: 'Kasumbalesa', label: 'Kasumbalesa' },
    ],
    'Kongo Central': [
        { id: 'Matadi', label: 'Matadi' },
        { id: 'Boma', label: 'Boma' },
        { id: 'Muanda', label: 'Muanda' },
    ],
    'Nord-Kivu': [
        { id: 'Goma', label: 'Goma' },
        { id: 'Beni', label: 'Beni' },
        { id: 'Butembo', label: 'Butembo' },
    ],
    'Sud-Kivu': [
        { id: 'Bukavu', label: 'Bukavu' },
        { id: 'Uvira', label: 'Uvira' },
    ],
    'Lualaba': [
        { id: 'Kolwezi', label: 'Kolwezi' },
        { id: 'Dilolo', label: 'Dilolo' },
    ],
    'Haut-Lomami': [
        { id: 'Kamina', label: 'Kamina' },
        { id: 'Kabongo', label: 'Kabongo' },
    ],
    'Kasaï': [
        { id: 'Tshikapa', label: 'Tshikapa' },
    ],
    'Kasaï-Central': [
        { id: 'Kananga', label: 'Kananga' },
    ],
    'Kasaï-Oriental': [
        { id: 'Mbuji-Mayi', label: 'Mbuji-Mayi' },
    ],
    'Équateur': [
        { id: 'Mbandaka', label: 'Mbandaka' },
    ],
    'Tshopo': [
        { id: 'Kisangani', label: 'Kisangani' },
    ],
    'Ituri': [
        { id: 'Bunia', label: 'Bunia' },
    ],
};

/**
 * Get cities for a given province.
 * Returns empty array if province not found.
 */
export const getCitiesForProvince = (province: string): { id: string; label: string }[] => {
    return CITIES[province] || [];
};
