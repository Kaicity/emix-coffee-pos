import { z } from "zod";

// Phone regex hỗ trợ số di động Việt Nam (10 số, bắt đầu 03, 05, 07, 08, 09) hoặc để trống
const phoneRegex = /^(0[3|5|7|8|9][0-9]{8})?$/;

// PIN code regex: 4 đến 6 chữ số
const pinCodeRegex = /^(\d{4,6})?$/;

export const staffFormSchema = z.object({
  id: z.string().optional(),
  full_name: z
    .string()
    .min(2, { message: "Họ và tên phải có ít nhất 2 ký tự" })
    .max(100, { message: "Họ và tên không được vượt quá 100 ký tự" }),
  email: z
    .string()
    .min(1, { message: "Vui lòng nhập địa chỉ email" })
    .email({ message: "Địa chỉ email không hợp lệ" }),
  phone: z
    .string()
    .refine((val) => !val || phoneRegex.test(val.replace(/\s+/g, "")), {
      message: "Số điện thoại không hợp lệ (10 chữ số)",
    })
    .optional()
    .nullable(),
  role: z.enum(["admin", "staff"], {
    message: "Vui lòng chọn vai trò hợp lệ",
  }),
  role_id: z.string().optional().nullable(),
  pin_code: z
    .string()
    .refine((val) => !val || pinCodeRegex.test(val), {
      message: "Mã PIN phải từ 4 đến 6 chữ số",
    })
    .optional()
    .nullable(),
  password: z
    .string()
    .min(6, { message: "Mật khẩu tối thiểu 6 ký tự" })
    .optional()
    .or(z.literal("")),
  is_active: z.boolean(),
});

export type StaffFormInput = z.infer<typeof staffFormSchema>;

export const roleFormSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .min(2, { message: "Tên vai trò phải có ít nhất 2 ký tự" })
    .max(100, { message: "Tên vai trò không được quá 100 ký tự" }),
  code: z
    .string()
    .min(2, { message: "Mã vai trò phải có ít nhất 2 ký tự" })
    .max(50, { message: "Mã vai trò không được quá 50 ký tự" })
    .regex(/^[a-z0-9_]+$/, {
      message: "Mã vai trò chỉ chứa chữ thường không dấu, số và dấu gạch dưới (vd: shift_leader)",
    }),
  description: z.string().max(255, { message: "Mô tả không quá 255 ký tự" }).optional().nullable(),
});

export type RoleFormInput = z.infer<typeof roleFormSchema>;

export const resetPinSchema = z.object({
  staff_id: z.string().min(1, { message: "Thiếu ID nhân viên" }),
  pin_code: z
    .string()
    .min(4, { message: "Mã PIN tối thiểu 4 chữ số" })
    .max(6, { message: "Mã PIN tối đa 6 chữ số" })
    .regex(/^\d{4,6}$/, { message: "Mã PIN chỉ được chứa các chữ số" }),
});

export type ResetPinInput = z.infer<typeof resetPinSchema>;
