import { Badge } from '@renderer/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@renderer/components/ui/card';
import { cn } from '@renderer/lib/utils';
import type { AppInfo, DshStatus } from '@unity-wright/contract';
import { useEffect, useState } from 'react';

import { toInfoRows } from './app-info-rows';
import { describeDshStatus, type StatusTone } from './dsh-status-text';

type State = { status: 'loading' } | { status: 'ready'; info: AppInfo } | { status: 'error' };

const toneClass: Record<StatusTone, string> = {
  pending: 'text-muted-foreground',
  ok: 'text-emerald-600 dark:text-emerald-400',
  error: 'text-destructive',
};

export function App() {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [dsh, setDsh] = useState<DshStatus>({ state: 'starting' });

  useEffect(() => {
    window.api.getAppInfo().then(
      (info) => {
        document.title = `${info.name} v${info.version}`;
        setState({ status: 'ready', info });
      },
      () => setState({ status: 'error' }),
    );
    window.api
      .getDshStatus()
      .then(setDsh, (error: unknown) => setDsh({ state: 'error', message: String(error) }));
  }, []);

  const dshText = describeDshStatus(dsh);

  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            Unity Wright MAS
            {state.status === 'ready' && (
              <Badge variant="secondary" data-testid="app-version">
                v{state.info.version}
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            Multi-agent harness for making Unity 2D games. This build only checks that packaging,
            releases and the embedded dsh runtime work.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {state.status === 'loading' && <p className="text-muted-foreground">Loading…</p>}
          {state.status === 'error' && (
            <p className="text-destructive" data-testid="build-status">
              Could not read app info from the main process.
            </p>
          )}
          {state.status === 'ready' && (
            <>
              <p className="mb-4 font-medium" data-testid="build-status">
                Build OK
              </p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
                {toInfoRows(state.info).map(({ label, value }) => (
                  <div key={label} className="contents">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-mono" data-testid={`info-${label.toLowerCase()}`}>
                      {value}
                    </dd>
                  </div>
                ))}
                <dt className="text-muted-foreground">dsh runtime</dt>
                <dd
                  className={cn('font-mono break-words', toneClass[dshText.tone])}
                  data-testid="dsh-status"
                >
                  {dshText.text}
                </dd>
              </dl>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
