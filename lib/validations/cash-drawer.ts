import { z } from 'zod';

export const openDrawerSchema = z.object({
  shiftId: z.string().uuid().nullable().optional(),
  openingCash: z
    .number({
      error: 'Số tiền mặt đầu ca phải là số.',
    })
    .min(0, 'Số tiền mặt đầu ca không thể là số âm.'),
  notes: z.string().max(500, 'Ghi chú không được vượt quá 500 ký tự.').optional().nullable(),
});

export type OpenDrawerInput = z.infer<typeof openDrawerSchema>;

export const closeDrawerSchema = z.object({
  shiftDrawerId: z.string().uuid('ID phiên két ca không hợp lệ.'),
  actualCashCounted: z
    .number({
      error: 'Tiền mặt kiểm đếm phải là số.',
    })
    .min(0, 'Tiền mặt thực tế không thể là số âm.'),
  denominationBreakdown: z.record(z.string(), z.number()).optional().default({}),
  bankTransferDeduction: z
    .number({
      error: 'Tiền chuyển khoản khấu trừ phải là số.',
    })
    .min(0, 'Tiền chuyển khoản khấu trừ không thể là số âm.')
    .optional()
    .default(0),
  notes: z.string().max(1000, 'Ghi chú giải trình không được vượt quá 1000 ký tự.').optional().nullable(),
});

export type CloseDrawerInput = z.infer<typeof closeDrawerSchema>;
