import { jsPDF } from 'jspdf';
import type { Prescription } from '../types/prescription';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface DoctorInfo {
    name: string;
    specialty?: string;
    city?: string;
    province?: string;
}

/**
 * Génère un PDF d'ordonnance médicale
 */
export const generatePrescriptionPdf = async (
    prescription: Prescription,
    doctorInfo: DoctorInfo,
    signatureDataUrl?: string
): Promise<Blob> => {
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    let yPos = 20;

    // Couleur primaire AfiaLink
    const primaryColor: [number, number, number] = [74, 144, 226]; // #4A90E2
    const textColor: [number, number, number] = [15, 23, 42]; // #0f172a
    const grayColor: [number, number, number] = [100, 116, 139]; // #64748b

    // === EN-TÊTE ===
    doc.setFillColor(...primaryColor);
    doc.rect(0, 0, pageWidth, 35, 'F');

    // Titre
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('ORDONNANCE MÉDICALE', pageWidth / 2, 18, { align: 'center' });

    // Sous-titre AfiaLink
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('AfiaLink - Santé Connectée', pageWidth / 2, 28, { align: 'center' });

    yPos = 50;

    // === INFORMATIONS MÉDECIN ===
    doc.setTextColor(...textColor);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Médecin Prescripteur', margin, yPos);
    yPos += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(`Dr. ${doctorInfo.name}`, margin, yPos);
    yPos += 5;

    if (doctorInfo.specialty) {
        doc.setTextColor(...grayColor);
        doc.text(doctorInfo.specialty, margin, yPos);
        yPos += 5;
    }

    if (doctorInfo.city && doctorInfo.province) {
        doc.text(`${doctorInfo.city}, ${doctorInfo.province}`, margin, yPos);
        yPos += 5;
    }

    // Date à droite
    const dateStr = format(
        new Date(prescription.prescription_date),
        'dd MMMM yyyy',
        { locale: fr }
    );
    doc.setTextColor(...textColor);
    doc.setFontSize(10);
    doc.text(`Date: ${dateStr}`, pageWidth - margin, 50, { align: 'right' });

    yPos += 10;

    // Ligne de séparation
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(0.5);
    doc.line(margin, yPos, pageWidth - margin, yPos);
    yPos += 15;

    // === INFORMATIONS PATIENT ===
    doc.setTextColor(...textColor);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Patient', margin, yPos);
    yPos += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text(prescription.patient?.full_name || 'Patient', margin, yPos);
    yPos += 15;

    // === DIAGNOSTIC ===
    if (prescription.diagnosis) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text('Diagnostic', margin, yPos);
        yPos += 7;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        const diagnosisLines = doc.splitTextToSize(prescription.diagnosis, pageWidth - 2 * margin);
        doc.text(diagnosisLines, margin, yPos);
        yPos += diagnosisLines.length * 5 + 10;
    }

    // === MÉDICAMENTS ===
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...primaryColor);
    doc.text('Prescription', margin, yPos);
    yPos += 10;

    const items = prescription.items || [];

    if (items.length > 0) {
        items.forEach((item, index) => {
            // Vérifier si on a besoin d'une nouvelle page
            if (yPos > 240) {
                doc.addPage();
                yPos = 20;
            }

            // Numéro et nom du médicament
            doc.setTextColor(...textColor);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.text(`${index + 1}. ${item.medication_name}`, margin, yPos);
            yPos += 6;

            // Détails
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.setTextColor(...grayColor);
            doc.text(`   Dosage: ${item.dosage}`, margin, yPos);
            yPos += 5;
            doc.text(`   Posologie: ${item.frequency}`, margin, yPos);
            yPos += 5;
            doc.text(`   Durée: ${item.duration}`, margin, yPos);
            yPos += 5;

            if (item.instructions) {
                doc.text(`   Instructions: ${item.instructions}`, margin, yPos);
                yPos += 5;
            }

            yPos += 5;
        });
    } else {
        doc.setTextColor(...grayColor);
        doc.setFontSize(10);
        doc.text('Aucun médicament prescrit', margin, yPos);
        yPos += 10;
    }

    // === NOTES ===
    if (prescription.notes) {
        yPos += 5;
        doc.setTextColor(...textColor);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('Notes', margin, yPos);
        yPos += 7;

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(10);
        const notesLines = doc.splitTextToSize(prescription.notes, pageWidth - 2 * margin);
        doc.text(notesLines, margin, yPos);
        yPos += notesLines.length * 5 + 10;
    }

    // === SIGNATURE ===
    // Positionner la signature en bas de page
    const signatureY = Math.max(yPos + 20, 220);

    doc.setDrawColor(...grayColor);
    doc.setLineWidth(0.3);
    doc.line(pageWidth - margin - 60, signatureY + 25, pageWidth - margin, signatureY + 25);

    doc.setTextColor(...grayColor);
    doc.setFontSize(9);
    doc.text('Signature du médecin', pageWidth - margin - 30, signatureY + 30, { align: 'center' });

    // Ajouter l'image de signature si disponible
    if (signatureDataUrl) {
        try {
            doc.addImage(signatureDataUrl, 'PNG', pageWidth - margin - 55, signatureY, 50, 20);
        } catch (e) {
            console.error('Erreur ajout signature:', e);
        }
    }

    // === PIED DE PAGE ===
    doc.setFontSize(8);
    doc.setTextColor(...grayColor);
    doc.text(
        'Cette ordonnance a été générée par AfiaLink - Plateforme de Télémédecine',
        pageWidth / 2,
        285,
        { align: 'center' }
    );
    doc.text(
        `ID: ${prescription.id.substring(0, 8).toUpperCase()}`,
        pageWidth / 2,
        290,
        { align: 'center' }
    );

    // Retourner le PDF comme Blob
    return doc.output('blob');
};

/**
 * Télécharger le PDF directement
 */
export const downloadPrescriptionPdf = async (
    prescription: Prescription,
    doctorInfo: DoctorInfo,
    signatureDataUrl?: string
): Promise<void> => {
    const blob = await generatePrescriptionPdf(prescription, doctorInfo, signatureDataUrl);

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ordonnance_${prescription.patient?.full_name?.replace(/\s+/g, '_') || 'patient'}_${format(new Date(), 'yyyyMMdd')}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};
