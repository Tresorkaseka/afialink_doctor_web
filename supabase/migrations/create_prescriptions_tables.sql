-- ============================================
-- Migration: Création des tables pour ordonnances numériques
-- AfiaLink Doctor Web - Prescription Feature
-- ============================================

-- Table principale des ordonnances
CREATE TABLE IF NOT EXISTS prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES appointments(id) ON DELETE SET NULL,
    prescription_date TIMESTAMPTZ DEFAULT NOW(),
    diagnosis TEXT,
    notes TEXT,
    signature_url TEXT,
    pdf_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table des médicaments/items de l'ordonnance
CREATE TABLE IF NOT EXISTS prescription_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prescription_id UUID NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
    medication_name TEXT NOT NULL,
    dosage TEXT NOT NULL,
    frequency TEXT NOT NULL,
    duration TEXT NOT NULL,
    instructions TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table des signatures numériques des médecins (une par médecin)
CREATE TABLE IF NOT EXISTS doctor_signatures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    signature_data_url TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Index pour performances
-- ============================================
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor_id ON prescriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_date ON prescriptions(prescription_date DESC);
CREATE INDEX IF NOT EXISTS idx_prescription_items_prescription_id ON prescription_items(prescription_id);

-- ============================================
-- RLS Policies
-- ============================================

-- Activer RLS
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescription_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctor_signatures ENABLE ROW LEVEL SECURITY;

-- Prescriptions: Médecin peut voir/modifier ses propres ordonnances
CREATE POLICY prescriptions_doctor_select ON prescriptions
    FOR SELECT
    TO authenticated
    USING (auth.uid() = doctor_id);

CREATE POLICY prescriptions_doctor_insert ON prescriptions
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = doctor_id);

CREATE POLICY prescriptions_doctor_update ON prescriptions
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = doctor_id)
    WITH CHECK (auth.uid() = doctor_id);

CREATE POLICY prescriptions_doctor_delete ON prescriptions
    FOR DELETE
    TO authenticated
    USING (auth.uid() = doctor_id);

-- Prescriptions: Patient peut voir ses ordonnances
CREATE POLICY prescriptions_patient_select ON prescriptions
    FOR SELECT
    TO authenticated
    USING (auth.uid() = patient_id);

-- Prescription Items: Accès via la prescription parente
CREATE POLICY prescription_items_select ON prescription_items
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM prescriptions p 
            WHERE p.id = prescription_id 
            AND (p.doctor_id = auth.uid() OR p.patient_id = auth.uid())
        )
    );

CREATE POLICY prescription_items_insert ON prescription_items
    FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM prescriptions p 
            WHERE p.id = prescription_id 
            AND p.doctor_id = auth.uid()
        )
    );

CREATE POLICY prescription_items_update ON prescription_items
    FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM prescriptions p 
            WHERE p.id = prescription_id 
            AND p.doctor_id = auth.uid()
        )
    );

CREATE POLICY prescription_items_delete ON prescription_items
    FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM prescriptions p 
            WHERE p.id = prescription_id 
            AND p.doctor_id = auth.uid()
        )
    );

-- Doctor Signatures: Médecin peut gérer sa propre signature
CREATE POLICY doctor_signatures_select ON doctor_signatures
    FOR SELECT
    TO authenticated
    USING (auth.uid() = doctor_id);

CREATE POLICY doctor_signatures_insert ON doctor_signatures
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = doctor_id);

CREATE POLICY doctor_signatures_update ON doctor_signatures
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = doctor_id)
    WITH CHECK (auth.uid() = doctor_id);

-- ============================================
-- Trigger pour updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_prescriptions_updated_at
    BEFORE UPDATE ON prescriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_doctor_signatures_updated_at
    BEFORE UPDATE ON doctor_signatures
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
