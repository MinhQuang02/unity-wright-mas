import type { AppInfo } from '@unity-wright/contract';

export interface InfoRow {
  label: string;
  value: string;
}

export function toInfoRows(info: AppInfo): InfoRow[] {
  return [
    { label: 'Platform', value: `${info.platform} (${info.arch})` },
    { label: 'Electron', value: info.versions.electron },
    { label: 'Chrome', value: info.versions.chrome },
    { label: 'Node', value: info.versions.node },
  ];
}
