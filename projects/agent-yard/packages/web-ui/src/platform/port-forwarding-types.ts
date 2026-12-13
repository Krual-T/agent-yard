export interface PortForwardRule {
  id: string;
  name: string;
  sourceHostId: string;
  targetHostId: string;
  serviceHost: string;
  servicePort: number;
  localPort: number;
}
export type PortForwardStatus = 'stopped' | 'starting' | 'running' | 'error';
export interface PortForwardSnapshot {
  hosts: { hostId: string; displayName: string }[];
  rules: (PortForwardRule & { status: PortForwardStatus; error?: string })[];
}
