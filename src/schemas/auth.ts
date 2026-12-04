import { z } from 'zod';

// Shared by register/reset forms: PasswordStrength.tsx scores against the same 4 criteria.
const WEAK_PASSWORD_MESSAGE = 'Mật khẩu tối thiểu 8 ký tự, gồm chữ hoa và số';
export const passwordSchema = z
  .string()
  .min(8, WEAK_PASSWORD_MESSAGE)
  .regex(/[A-Z]/, WEAK_PASSWORD_MESSAGE)
  .regex(/[0-9]/, WEAK_PASSWORD_MESSAGE);

export const loginSchema = z.object({
  // shortcut: backend auth only looks accounts up by email (see account.auth.service.js), so a
  // "Mã sinh viên" value typed here is simply forwarded as the email field — there is no
  // separate student-code lookup on the real API. Upgrade: add a code->email lookup endpoint.
  identifier: z.string().min(1, 'Vui lòng nhập email hoặc mã sinh viên'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
  remember: z.boolean().optional(),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z.string().min(1, 'Họ tên không được để trống'),
    email: z.email('Email không đúng định dạng'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Nhập lại mật khẩu không được để trống'),
    agreeTerms: z.boolean().refine((v) => v === true, { message: 'Vui lòng đồng ý điều khoản sử dụng' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu nhập lại không khớp',
    path: ['confirmPassword'],
  });
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email('Email không đúng định dạng'),
});
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Nhập lại mật khẩu không được để trống'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu nhập lại không khớp',
    path: ['confirmPassword'],
  });
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const otpSchema = z.object({
  otp: z.string().length(6, 'Vui lòng nhập đủ 6 số'),
});
export type OtpFormValues = z.infer<typeof otpSchema>;
