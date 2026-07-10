import { z } from 'zod';

export const createBlogSchema = z.object({
  title: z
    .string({ error: 'Title is required' })
    .min(3, 'Title must be at least 3 characters')
    .max(100, 'Title must be at most 100 characters')
    .refine((val) => !val.startsWith(' '), { message: 'Title cannot start with a space' })
    .refine((val) => !/\s{2,}/.test(val), { message: 'Title cannot contain continuous spaces' }),
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .max(200, 'Slug must be at most 200 characters')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase with hyphens only')
    .optional(),
  excerpt: z
    .string({ error: 'Excerpt is required' })
    .min(10, 'Excerpt must be at least 10 characters')
    .max(500, 'Excerpt must be at most 500 characters'),
  content: z
    .string({ error: 'Content is required' })
    .min(50, 'Content must be at least 50 characters'),
  thumbnail: z.object({
    url: z.string().url('Invalid thumbnail URL'),
    publicId: z.string().min(1, 'Thumbnail public ID is required'),
  }),
  contentImages: z
    .array(
      z.object({
        url: z.string().url('Invalid image URL'),
        publicId: z.string().min(1, 'Image public ID is required'),
        position: z.number().int().min(0),
      }),
    )
    .max(2, 'Maximum 2 content images allowed')
    .optional()
    .default([]),
  tags: z
    .array(z.string().min(1).max(50))
    .max(10, 'Maximum 10 tags allowed')
    .optional()
    .default([]),
  status: z.enum(['draft', 'published']).optional().default('draft'),
});

export const updateBlogSchema = createBlogSchema.partial();

export type CreateBlogDto = z.infer<typeof createBlogSchema>;
export type UpdateBlogDto = z.infer<typeof updateBlogSchema>;
