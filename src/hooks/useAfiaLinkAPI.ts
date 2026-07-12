import { useCallback, useEffect, useState } from 'react';
import type {
    ChatHistoryMessage,
    HealthStatus,
    IngestStats,
    Message,
    Source,
    UploadedDocument,
} from '../types/mongagai';

const API_BASE =
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
    'https://afialink-backend.onrender.com';

export type ApiStatus = 'unknown' | 'online' | 'offline';

interface RawCollectionStats {
    name?: string;
    points_count?: number;
    vectors_count?: number;
}

interface RawIngestStatsResponse {
    collection?: string;
    points_count?: number;
    vectors_count?: number;
    main?: RawCollectionStats;
}

const TIER_DOMAINS: Array<{ tier: Source['tier']; label: string; domains: string[] }> = [
    {
        tier: 'tier_1',
        label: 'Source officielle',
        domains: ['who.int', 'afro.who.int', 'sante.gouv.cd'],
    },
    {
        tier: 'tier_2',
        label: 'Programme national RDC',
        domains: ['pnlprdc.org', 'pnls.cd', 'pnlt.cd', 'inrb.net'],
    },
    {
        tier: 'tier_3',
        label: 'Academique/ONG',
        domains: ['ncbi.nlm.nih.gov', 'pubmed.ncbi.nlm.nih.gov', 'msf.org', 'unicef.org', 'gavi.org'],
    },
    {
        tier: 'tier_4',
        label: 'Actualites/Donnees',
        domains: ['reliefweb.int', 'radiookapi.net', 'actualite.cd', 'humdata.org'],
    },
];

const PATIENT_DOCUMENT_MESSAGE = (filename: string, chunksCount: number) =>
    `Dossier patient ${filename} charge avec succes (${chunksCount} sections indexees).`;

function normalizeIngestStats(data: RawIngestStatsResponse): IngestStats | null {
    if (typeof data.points_count === 'number') {
        return {
            collection: data.collection ?? 'main',
            points_count: data.points_count,
            vectors_count: data.vectors_count ?? data.points_count,
        };
    }

    if (data.main && typeof data.main.points_count === 'number') {
        return {
            collection: data.main.name ?? 'main',
            points_count: data.main.points_count,
            vectors_count: data.main.vectors_count ?? data.main.points_count,
        };
    }

    return null;
}

function inferSourceMetadata(url: string): Pick<Source, 'tier' | 'label'> {
    try {
        const hostname = new URL(url).hostname.replace('www.', '');
        const matched = TIER_DOMAINS.find(({ domains }) =>
            domains.some((domain) => hostname.includes(domain)),
        );
        if (matched) {
            return { tier: matched.tier, label: matched.label };
        }
    } catch {
        // Ignore malformed URL and fall back to generic source metadata.
    }

    return {
        tier: 'tier_4',
        label: 'Source referencee',
    };
}

function normalizeSourceEntry(entry: unknown): Source | null {
    if (typeof entry === 'string') {
        const url = entry.trim();
        if (!url) return null;
        return {
            url,
            ...inferSourceMetadata(url),
        };
    }

    if (!entry || typeof entry !== 'object') {
        return null;
    }

    const candidate = entry as Record<string, unknown>;
    const url = typeof candidate.url === 'string' ? candidate.url.trim() : '';
    if (!url) return null;

    const fallback = inferSourceMetadata(url);
    return {
        url,
        tier: typeof candidate.tier === 'string' && candidate.tier ? candidate.tier : fallback.tier,
        confidence:
            typeof candidate.confidence === 'number'
                ? candidate.confidence
                : typeof candidate.confidence === 'string'
                    ? Number(candidate.confidence)
                    : undefined,
        label: typeof candidate.label === 'string' && candidate.label ? candidate.label : fallback.label,
    };
}

function normalizeSources(payload: unknown): Source[] {
    if (!Array.isArray(payload)) {
        return [];
    }

    return payload
        .map((entry) => normalizeSourceEntry(entry))
        .filter((entry): entry is Source => Boolean(entry));
}

function buildTransportErrorMessage(error: unknown): string {
    const message = error instanceof Error ? error.message.trim() : '';
    if (!message || message.startsWith('HTTP ')) {
        return 'Echec de connexion au serveur AfiaLink.';
    }
    return message;
}

function serializeRecentHistory(messages: Message[], maxMessages = 8): ChatHistoryMessage[] {
    return messages
        .slice(-maxMessages)
        .map(({ role, content }) => ({ role, content }))
        .filter(({ content }) => Boolean(content.trim()));
}

function normalizeUploadErrorDetail(detail: string): string {
    const lowered = detail.toLowerCase();
    if (lowered.includes('content_sha1') && lowered.includes('index required but not found')) {
        return "Le serveur MongagAI n'est pas encore configure pour indexer les documents (index content_sha1 manquant). Le correctif backend est pret; redeployez le service puis reessayez l'upload.";
    }
    return detail;
}

export function useAfiaLinkAPI() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [apiStatus, setApiStatus] = useState<ApiStatus>('unknown');
    const [healthData, setHealthData] = useState<HealthStatus | null>(null);
    const [ingestStats, setIngestStats] = useState<IngestStats | null>(null);
    const [uploadedDocument, setUploadedDocument] = useState<UploadedDocument | null>(null);
    const [isUploading, setIsUploading] = useState(false);

    const checkApiHealth = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE}/health`);
            if (!response.ok) {
                setApiStatus('offline');
                return;
            }

            const data = await response.json();
            setHealthData(data);
            setApiStatus('online');
        } catch {
            setApiStatus('offline');
        }
    }, []);

    const fetchIngestStats = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE}/ingest/stats`);
            if (!response.ok) return;
            const data = await response.json();
            setIngestStats(normalizeIngestStats(data));
        } catch {
            // Optional stats; keep UI usable even if this call fails.
        }
    }, []);

    const uploadDocument = useCallback(async (file: File) => {
        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch(`${API_BASE}/upload-document`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const error = await response.json().catch(() => ({ detail: `HTTP ${response.status}` }));
                const rawDetail =
                    typeof error.detail === 'string'
                        ? error.detail
                        : typeof error.message === 'string'
                            ? error.message
                            : `HTTP ${response.status}`;
                throw new Error(normalizeUploadErrorDetail(rawDetail));
            }

            const data = await response.json();
            const document: UploadedDocument = {
                documentId: data.document_id,
                filename: data.filename,
                chunksCount: data.chunks_count,
            };

            setUploadedDocument(document);
            setMessages((previous) => [
                ...previous,
                {
                    role: 'assistant',
                    content: PATIENT_DOCUMENT_MESSAGE(document.filename, document.chunksCount),
                    createdAt: new Date().toISOString(),
                },
            ]);

            return document;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
            setMessages((previous) => [
                ...previous,
                {
                    role: 'assistant',
                    content: `Echec de l'upload du dossier patient: ${errorMessage}`,
                    createdAt: new Date().toISOString(),
                },
            ]);
            throw error;
        } finally {
            setIsUploading(false);
        }
    }, []);

    const clearDocument = useCallback(() => {
        setUploadedDocument(null);
    }, []);

    const sendMessage = useCallback(
        async (input: string) => {
            if (!input.trim() || isLoading) return;

            const userMessage: Message = {
                role: 'user',
                content: input,
                createdAt: new Date().toISOString(),
            };
            setMessages((previous) => [...previous, userMessage]);
            setIsLoading(true);

            try {
                const history = serializeRecentHistory(messages);
                const body: {
                    question: string;
                    document_id?: string;
                    messages?: ChatHistoryMessage[];
                } = { question: input };
                if (uploadedDocument) {
                    body.document_id = uploadedDocument.documentId;
                }
                if (history.length > 0) {
                    body.messages = history;
                }

                const response = await fetch(`${API_BASE}/chat`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body),
                });

                if (!response.ok) {
                    const errorPayload = await response.json().catch(() => null);
                    const detail =
                        errorPayload && typeof errorPayload.detail === 'string'
                            ? errorPayload.detail
                            : `HTTP ${response.status}`;
                    throw new Error(detail);
                }

                const data = await response.json();
                setMessages((previous) => [
                    ...previous,
                    {
                        role: 'assistant',
                        content: data.answer,
                        sources: normalizeSources(data.sources),
                        metadata: data.metadata,
                        latency_s: data.latency_s,
                        createdAt: new Date().toISOString(),
                    },
                ]);
            } catch (error) {
                setMessages((previous) => [
                    ...previous,
                    {
                        role: 'assistant',
                        content: buildTransportErrorMessage(error),
                        createdAt: new Date().toISOString(),
                    },
                ]);
            } finally {
                setIsLoading(false);
            }
        },
        [isLoading, messages, uploadedDocument],
    );

    const clearConversation = useCallback(() => {
        setMessages([]);
        setUploadedDocument(null);
    }, []);

    useEffect(() => {
        checkApiHealth();
        fetchIngestStats();
    }, [checkApiHealth, fetchIngestStats]);

    return {
        messages,
        isLoading,
        apiStatus,
        healthData,
        ingestStats,
        uploadedDocument,
        isUploading,
        sendMessage,
        uploadDocument,
        clearDocument,
        clearConversation,
        checkApiHealth,
    };
}
