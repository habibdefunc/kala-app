import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Masukkan alamat email yang valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter'),
  email: z.string().trim().email('Masukkan alamat email yang valid').max(255),
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter')
    .max(72, 'Password maksimal 72 karakter'),
  timezone: z.string().max(64).optional(),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter'),
  bio: z.string().trim().max(160, 'Bio maksimal 160 karakter').optional().or(z.literal('')),
});

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;

export const updatePreferencesSchema = z.object({
  theme_preference: z.enum(['light', 'dark']).optional(),
  timezone: z.string().max(64).optional(),
  in_app_notifications_enabled: z.boolean().optional(),
});

export type UpdatePreferencesFormValues = z.infer<typeof updatePreferencesSchema>;

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Password saat ini wajib diisi'),
    new_password: z
      .string()
      .min(8, 'Password baru minimal 8 karakter')
      .max(72, 'Password baru maksimal 72 karakter'),
    confirm_password: z.string().min(1, 'Konfirmasi password wajib diisi'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: 'Konfirmasi password tidak cocok',
    path: ['confirm_password'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
