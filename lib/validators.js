import { z } from 'zod';
import { SAFE_TEXT_REGEX, SAFE_PHONE_REGEX, SAFE_TEXT_ERROR_MSG } from './inputSanitizer';

export async function readJsonBody(request, fallback = {}) {
  try {
    const text = await request.text();
    if (!text) return fallback;

    try {
      return JSON.parse(text);
    } catch {
      const params = new URLSearchParams(text);
      return Object.fromEntries(params.entries());
    }
  } catch {
    return fallback;
  }
}

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, 'Nama lengkap masih kurang dari syarat minimal 3 karakter.')
      .regex(SAFE_TEXT_REGEX, SAFE_TEXT_ERROR_MSG),
    email: z.string().trim().email('Format email tidak valid.'),
    phone: z
      .union([
        z
          .string()
          .trim()
          .min(8, 'Nomor telepon minimal 8 angka.')
          .regex(SAFE_PHONE_REGEX, 'Nomor telepon hanya boleh berisi angka.'),
        z.undefined(),
        z.null(),
        z.literal(''),
      ])
      .transform((value) => (value ? value.toString().trim() : undefined)),
    password: z.string().min(8, 'Kata sandi minimal 8 karakter.'),
    confirmPassword: z
      .union([z.string().min(8, 'Konfirmasi kata sandi minimal 8 karakter.'), z.undefined(), z.null(), z.literal('')])
      .transform((value) => (value ? value.toString().trim() : undefined)),
  })
  .superRefine((data, ctx) => {
    if (data.password && data.confirmPassword && data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Konfirmasi kata sandi tidak cocok.',
      });
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid.'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter.'),
});

export const createCaseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Judul perkara masih kurang dari syarat minimal 5 karakter.')
    .regex(SAFE_TEXT_REGEX, SAFE_TEXT_ERROR_MSG),
  description: z
    .string()
    .trim()
    .min(20, 'Kronologi permasalahan masih kurang dari syarat minimal 20 karakter.')
    .regex(SAFE_TEXT_REGEX, SAFE_TEXT_ERROR_MSG),
  serviceType: z
    .enum(['KONSULTASI_HUKUM', 'PENDAMPINGAN_HUKUM', 'LEGAL_OPINION', 'MEDIASI', 'PENDAFTARAN_HKI', 'PRO_BONO'])
    .optional()
    .nullable(),
  isProBono: z.boolean().optional().default(false),
  proBonoProof: z.string().trim().optional().nullable(),
});

// Backward compatibility schema (optional scheduling fields)
export const wizardCaseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Judul perkara masih kurang dari syarat minimal 5 karakter.')
    .regex(SAFE_TEXT_REGEX, SAFE_TEXT_ERROR_MSG),
  description: z
    .string()
    .trim()
    .min(20, 'Kronologi permasalahan masih kurang dari syarat minimal 20 karakter.')
    .regex(SAFE_TEXT_REGEX, SAFE_TEXT_ERROR_MSG),
  serviceType: z.enum([
    'KONSULTASI_HUKUM',
    'PENDAMPINGAN_HUKUM',
    'LEGAL_OPINION',
    'MEDIASI',
    'PENDAFTARAN_HKI',
    'PRO_BONO',
  ]),
  consultantId: z.string().trim().optional().nullable(),
  scheduledAt: z.string().optional().nullable(),
  mode: z.enum(['online', 'offline']).optional().default('online'),
  location: z.string().trim().regex(SAFE_TEXT_REGEX, SAFE_TEXT_ERROR_MSG).optional().default(''),
  proBonoProof: z.string().trim().optional().nullable(),
});

export const documentUploadSchema = z.object({
  source: z.enum(['CLIENT', 'CONSULTANT_GENERATED', 'EXTERNAL_OFFICIAL']).optional(),
});

export const generateDocSchema = z.object({
  templateType: z.enum(['RINGKASAN_KONSULTASI', 'LEGAL_OPINION', 'SURAT_KUASA', 'SOMASI']),
});

export const submitCompletionSchema = z.object({
  closingNotes: z
    .string()
    .trim()
    .min(10, 'Ringkasan laporan penyelesaian masih kurang dari syarat minimal 10 karakter.')
    .regex(SAFE_TEXT_REGEX, SAFE_TEXT_ERROR_MSG),
  selectedDocId: z.string().optional().nullable(),
});

export const reviewCompletionSchema = z
  .object({
    action: z.enum(['ACC', 'REJECT']),
    rejectionReason: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.action === 'REJECT') {
      const reason = (data.rejectionReason || '').trim();
      if (reason.length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rejectionReason'],
          message: 'Catatan alasan penolakan masih kurang dari syarat minimal 10 karakter.',
        });
      } else if (!SAFE_TEXT_REGEX.test(reason)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rejectionReason'],
          message: SAFE_TEXT_ERROR_MSG,
        });
      }
    }
  });
