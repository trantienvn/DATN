import { z } from 'zod';

// Ảnh chụp ngữ cảnh (mục 4 docs/dac-ta-agent.md): không tên/email sinh viên.
export const ContextSnapshotSchema = z.object({
  classrooms: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string(),
      chapters: z.array(z.object({ id: z.string().uuid(), name: z.string() })),
      documents: z.array(z.object({ id: z.string().uuid(), fileName: z.string() })),
    }),
  ),
});

export type ContextSnapshot = z.infer<typeof ContextSnapshotSchema>;
