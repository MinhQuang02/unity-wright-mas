import type { DshStatus } from '@unity-wright/contract';

export type StatusTone = 'pending' | 'ok' | 'error';

export function describeDshStatus(status: DshStatus): { text: string; tone: StatusTone } {
  switch (status.state) {
    case 'starting':
      return { text: 'starting…', tone: 'pending' };
    case 'ready':
      return {
        text: `connected (dsh ${status.dshVersion}, ${status.serverName} ${status.serverVersion})`,
        tone: 'ok',
      };
    case 'error':
      return { text: `failed: ${status.message}`, tone: 'error' };
  }
}
