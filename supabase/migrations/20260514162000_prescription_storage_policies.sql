-- ============================================
-- Migration: Storage policies for prescription PDFs
-- AfiaLink Doctor Web - Prescription PDF upload/read
-- ============================================

-- The Doctor Web app stores generated prescription PDFs under:
--   medical-documents/prescriptions/{prescription_id}/{file_name}.pdf
--
-- These policies keep the bucket private while allowing:
-- - the prescribing doctor to upload/update/delete the generated PDF;
-- - the doctor and the concerned patient to read the generated PDF.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'medical-documents',
    'medical-documents',
    false,
    10485760,
    ARRAY['application/pdf', 'image/png', 'image/jpeg']::text[]
)
ON CONFLICT (id) DO UPDATE
SET
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "prescription_pdf_doctor_insert" ON storage.objects;
DROP POLICY IF EXISTS "prescription_pdf_doctor_update" ON storage.objects;
DROP POLICY IF EXISTS "prescription_pdf_doctor_delete" ON storage.objects;
DROP POLICY IF EXISTS "prescription_pdf_participants_select" ON storage.objects;

CREATE POLICY "prescription_pdf_doctor_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'medical-documents'
    AND (storage.foldername(name))[1] = 'prescriptions'
    AND COALESCE((storage.foldername(name))[2], '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND EXISTS (
      SELECT 1
      FROM public.prescriptions p
      WHERE p.id = ((storage.foldername(name))[2])::uuid
        AND p.doctor_id = auth.uid()
    )
  );

CREATE POLICY "prescription_pdf_doctor_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'medical-documents'
    AND (storage.foldername(name))[1] = 'prescriptions'
    AND COALESCE((storage.foldername(name))[2], '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND EXISTS (
      SELECT 1
      FROM public.prescriptions p
      WHERE p.id = ((storage.foldername(name))[2])::uuid
        AND p.doctor_id = auth.uid()
    )
  )
  WITH CHECK (
    bucket_id = 'medical-documents'
    AND (storage.foldername(name))[1] = 'prescriptions'
    AND COALESCE((storage.foldername(name))[2], '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND EXISTS (
      SELECT 1
      FROM public.prescriptions p
      WHERE p.id = ((storage.foldername(name))[2])::uuid
        AND p.doctor_id = auth.uid()
    )
  );

CREATE POLICY "prescription_pdf_doctor_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'medical-documents'
    AND (storage.foldername(name))[1] = 'prescriptions'
    AND COALESCE((storage.foldername(name))[2], '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND EXISTS (
      SELECT 1
      FROM public.prescriptions p
      WHERE p.id = ((storage.foldername(name))[2])::uuid
        AND p.doctor_id = auth.uid()
    )
  );

CREATE POLICY "prescription_pdf_participants_select"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'medical-documents'
    AND (storage.foldername(name))[1] = 'prescriptions'
    AND COALESCE((storage.foldername(name))[2], '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND EXISTS (
      SELECT 1
      FROM public.prescriptions p
      WHERE p.id = ((storage.foldername(name))[2])::uuid
        AND (p.doctor_id = auth.uid() OR p.patient_id = auth.uid())
    )
  );
