import { useState, useEffect, type FormEvent } from 'react';
import { Plus, Trash2, FileText, AlertCircle } from 'lucide-react';
import { SignaturePad } from './SignaturePad';
import { prescriptionService } from '../services/prescriptionService';
import { signatureService } from '../services/signatureService';
import { generatePrescriptionPdf, downloadPrescriptionPdf } from '../utils/pdfGenerator';
import type { PrescriptionItem, PrescriptionFormData, Prescription } from '../types/prescription';
import './PrescriptionForm.css';

interface PrescriptionFormProps {
    doctorId: string;
    doctorInfo: {
        name: string;
        specialty?: string;
        city?: string;
        province?: string;
    };
    onSuccess?: (prescription: Prescription) => void;
    onCancel?: () => void;
    preselectedPatientId?: string;
}

interface PatientOption {
    id: string;
    full_name: string;
}

const emptyItem: Omit<PrescriptionItem, 'id' | 'prescription_id'> = {
    medication_name: '',
    dosage: '',
    frequency: '',
    duration: '',
    instructions: ''
};

export const PrescriptionForm = ({
    doctorId,
    doctorInfo,
    onSuccess,
    onCancel,
    preselectedPatientId
}: PrescriptionFormProps) => {
    const [patients, setPatients] = useState<PatientOption[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [savedSignature, setSavedSignature] = useState<string | null>(null);

    // Form state
    const [patientId, setPatientId] = useState(preselectedPatientId || '');
    const [diagnosis, setDiagnosis] = useState('');
    const [notes, setNotes] = useState('');
    const [items, setItems] = useState<Omit<PrescriptionItem, 'id' | 'prescription_id'>[]>([{ ...emptyItem }]);
    const [signatureDataUrl, setSignatureDataUrl] = useState<string>('');

    useEffect(() => {
        loadPatients();
        loadSavedSignature();
    }, [doctorId]);

    const loadPatients = async () => {
        const linkedPatients = await prescriptionService.getLinkedPatients(doctorId);
        setPatients(linkedPatients);
    };

    const loadSavedSignature = async () => {
        const signature = await signatureService.getSignature(doctorId);
        if (signature) {
            setSavedSignature(signature.signature_data_url);
            setSignatureDataUrl(signature.signature_data_url);
        }
    };

    const handleAddItem = () => {
        setItems([...items, { ...emptyItem }]);
    };

    const handleRemoveItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const handleItemChange = (
        index: number,
        field: keyof Omit<PrescriptionItem, 'id' | 'prescription_id'>,
        value: string
    ) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], [field]: value };
        setItems(newItems);
    };

    const handleSignatureSave = async (dataUrl: string) => {
        setSignatureDataUrl(dataUrl);
        // Sauvegarder la signature pour utilisation future
        await signatureService.saveSignature(doctorId, dataUrl);
        setSavedSignature(dataUrl);
    };

    const handleSignatureClear = () => {
        setSignatureDataUrl('');
    };

    const validateForm = (): boolean => {
        if (!patientId) {
            setError('Veuillez sélectionner un patient');
            return false;
        }
        if (!diagnosis.trim()) {
            setError('Veuillez entrer un diagnostic');
            return false;
        }
        if (items.length === 0 || !items[0].medication_name) {
            setError('Veuillez ajouter au moins un médicament');
            return false;
        }
        if (!signatureDataUrl) {
            setError('Veuillez ajouter votre signature');
            return false;
        }

        // Valider chaque item
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (!item.medication_name || !item.dosage || !item.frequency || !item.duration) {
                setError(`Veuillez compléter tous les champs du médicament ${i + 1}`);
                return false;
            }
        }

        setError(null);
        return true;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setLoading(true);
        setError(null);

        try {
            const formData: PrescriptionFormData = {
                patient_id: patientId,
                diagnosis,
                notes: notes || undefined,
                items: items.filter(item => item.medication_name),
                signature_data_url: signatureDataUrl
            };

            // Créer l'ordonnance
            const prescription = await prescriptionService.createPrescription(doctorId, formData);

            if (!prescription) {
                throw new Error('Erreur lors de la création de l\'ordonnance');
            }

            // Ajouter les infos patient pour le PDF
            const selectedPatient = patients.find(p => p.id === patientId);
            const fullPrescription: Prescription = {
                ...prescription,
                items: items as PrescriptionItem[],
                patient: selectedPatient ? {
                    full_name: selectedPatient.full_name,
                    avatar_url: null
                } : undefined
            };

            // L'ordonnance existe déjà en base: on met à jour l'UI tout de suite.
            onSuccess?.(prescription);
            window.dispatchEvent(new CustomEvent('refresh-dashboard-stats'));

            // Le PDF est un bonus. Si l'export/storage échoue, on ne bloque pas la création.
            try {
                await downloadPrescriptionPdf(fullPrescription, doctorInfo, signatureDataUrl);

                const pdfBlob = await generatePrescriptionPdf(fullPrescription, doctorInfo, signatureDataUrl);
                const fileName = `ordonnance_${new Date().toISOString().split('T')[0]}.pdf`;
                await prescriptionService.uploadPdf(prescription.id, pdfBlob, fileName);
            } catch (pdfError) {
                console.error('Error generating or uploading prescription PDF:', pdfError);
            }
        } catch (err) {
            console.error('Error creating prescription:', err);
            setError(err instanceof Error ? err.message : 'Une erreur est survenue');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form className="prescription-form" onSubmit={handleSubmit}>
            <h2 className="form-title">
                <FileText size={24} />
                Nouvelle Ordonnance
            </h2>

            {error && (
                <div className="form-error">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            {/* Sélection Patient */}
            <div className="form-group">
                <label>Patient *</label>
                <select
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    required
                >
                    <option value="">-- Sélectionner un patient --</option>
                    {patients.map(patient => (
                        <option key={patient.id} value={patient.id}>
                            {patient.full_name}
                        </option>
                    ))}
                </select>
            </div>

            {/* Diagnostic */}
            <div className="form-group">
                <label>Diagnostic *</label>
                <textarea
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="Décrivez le diagnostic..."
                    rows={3}
                    required
                />
            </div>

            {/* Médicaments */}
            <div className="form-section">
                <div className="section-header">
                    <h3>Médicaments Prescrits</h3>
                    <button
                        type="button"
                        className="add-item-btn"
                        onClick={handleAddItem}
                    >
                        <Plus size={18} />
                        Ajouter
                    </button>
                </div>

                {items.map((item, index) => (
                    <div key={index} className="medication-item">
                        <div className="item-header">
                            <span className="item-number">{index + 1}</span>
                            {items.length > 1 && (
                                <button
                                    type="button"
                                    className="remove-item-btn"
                                    onClick={() => handleRemoveItem(index)}
                                >
                                    <Trash2 size={16} />
                                </button>
                            )}
                        </div>

                        <div className="medication-fields">
                            <div className="form-group">
                                <label>Nom du médicament *</label>
                                <input
                                    type="text"
                                    value={item.medication_name}
                                    onChange={(e) => handleItemChange(index, 'medication_name', e.target.value)}
                                    placeholder="Ex: Paracétamol 500mg"
                                    required
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label>Dosage *</label>
                                    <input
                                        type="text"
                                        value={item.dosage}
                                        onChange={(e) => handleItemChange(index, 'dosage', e.target.value)}
                                        placeholder="Ex: 1 comprimé"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Fréquence *</label>
                                    <input
                                        type="text"
                                        value={item.frequency}
                                        onChange={(e) => handleItemChange(index, 'frequency', e.target.value)}
                                        placeholder="Ex: 3x par jour"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Durée *</label>
                                    <input
                                        type="text"
                                        value={item.duration}
                                        onChange={(e) => handleItemChange(index, 'duration', e.target.value)}
                                        placeholder="Ex: 7 jours"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Instructions particulières</label>
                                <input
                                    type="text"
                                    value={item.instructions}
                                    onChange={(e) => handleItemChange(index, 'instructions', e.target.value)}
                                    placeholder="Ex: À prendre pendant les repas"
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Notes */}
            <div className="form-group">
                <label>Notes additionnelles</label>
                <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Recommandations, contre-indications, suivi..."
                    rows={2}
                />
            </div>

            {/* Signature */}
            <div className="form-section signature-section">
                <SignaturePad
                    onSave={handleSignatureSave}
                    onClear={handleSignatureClear}
                    initialSignature={savedSignature || undefined}
                />
                {signatureDataUrl && (
                    <div className="signature-status">
                        ✓ Signature validée
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="form-actions">
                <button
                    type="button"
                    className="btn-cancel"
                    onClick={onCancel}
                    disabled={loading}
                >
                    Annuler
                </button>
                <button
                    type="submit"
                    className="btn-submit"
                    disabled={loading}
                >
                    {loading ? 'Génération...' : 'Générer l\'ordonnance PDF'}
                </button>
            </div>
        </form>
    );
};
