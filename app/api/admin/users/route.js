import { requireRole } from '../../../../lib/auth';
import { prisma } from '../../../../lib/prisma';
import { ALL_ROLES, CONSULTANT_DIVISIONS, SYSTEM_ADMIN_ROLES, isAdvocateRole } from '../../../../lib/roles';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { SAFE_TEXT_REGEX, SAFE_PHONE_REGEX, SAFE_TEXT_ERROR_MSG } from '../../../../lib/inputSanitizer';

const createUserSchema = z.object({
  role: z.enum(ALL_ROLES),
  name: z
    .string()
    .trim()
    .min(3, 'Nama lengkap masih kurang dari syarat minimal 3 karakter.')
    .regex(SAFE_TEXT_REGEX, SAFE_TEXT_ERROR_MSG),
  email: z.string().email('Email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  phone: z
    .string()
    .trim()
    .min(8, 'Nomor telepon minimal 8 angka.')
    .regex(SAFE_PHONE_REGEX, 'Nomor telepon hanya boleh berisi angka.')
    .optional(),
  consultantData: z.object({
    type: z.enum(['PENGACARA_PUBLIK', 'ADVOKAT']),
    division: z.enum(CONSULTANT_DIVISIONS).optional(),
    bio: z
      .string()
      .trim()
      .min(10, 'Bio konsultan minimal 10 karakter.')
      .regex(SAFE_TEXT_REGEX, SAFE_TEXT_ERROR_MSG)
      .optional(),
    specialization: z.array(z.string()).optional()
  }).optional()
});

export async function GET(request) {
  const auth = await requireRole(SYSTEM_ADMIN_ROLES);
  if (auth.error) return auth.error;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      provider: true,
      isVerified: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      consultantProfile: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return Response.json({ users });
}

export async function POST(request) {
  const auth = await requireRole(SYSTEM_ADMIN_ROLES);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message || 'Input tidak valid.' }, { status: 400 });
    }

    const { role, name, email, password, phone, consultantData } = parsed.data;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return Response.json({ error: 'Email sudah terdaftar.' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userData = {
      name,
      email,
      phone,
      role,
      passwordHash: hashedPassword,
      provider: 'CREDENTIALS',
      hasManualPassword: true,
      isVerified: true,
    };

    if (isAdvocateRole(role)) {
      if (role === 'CONSULTANT' && !consultantData?.division) {
        return Response.json({ error: 'Kategori konsultan (Litigasi atau Non-Litigasi) wajib dipilih.' }, { status: 400 });
      }
      const division = consultantData?.division || 'NON_LITIGASI';
      const profile = consultantData || {
        type: division === 'LITIGASI' ? 'ADVOKAT' : 'PENGACARA_PUBLIK',
        division,
        bio: undefined,
        specialization: [],
      };

      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({ data: userData });
        await tx.consultantProfile.create({
          data: {
            userId: user.id,
            type: profile.type,
            division,
            bio: profile.bio,
            specialization: profile.specialization || [],
            isAvailable: true
          }
        });
      });
    } else {
      await prisma.user.create({ data: userData });
    }

    return Response.json({ message: 'User berhasil dibuat' }, { status: 201 });
  } catch (error) {
    console.error('Create user error:', error);
    return Response.json({ error: 'Terjadi kesalahan pada server saat membuat user.' }, { status: 500 });
  }
}
