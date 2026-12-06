import { z } from 'zod';

export const AppInfoSchema = z.object({
  name: z.string().min(1),
  version: z.string().min(1),
  platform: z.string().min(1),
  arch: z.string().min(1),
  versions: z.object({
    electron: z.string().min(1),
    chrome: z.string().min(1),
    node: z.string().min(1),
  }),
});

export type AppInfo = z.infer<typeof AppInfoSchema>;
