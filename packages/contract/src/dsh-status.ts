import { z } from 'zod';

/** Lifecycle of the embedded dsh runtime as seen by the desktop UI. */
export const DshStatusSchema = z.discriminatedUnion('state', [
  z.object({ state: z.literal('starting') }),
  z.object({
    state: z.literal('ready'),
    /** dsh package version bundled with the app. */
    dshVersion: z.string().min(1),
    /** Wire identity returned by the SDK `initialize` handshake. */
    serverName: z.string().min(1),
    serverVersion: z.string().min(1),
  }),
  z.object({ state: z.literal('error'), message: z.string().min(1) }),
]);

export type DshStatus = z.infer<typeof DshStatusSchema>;
