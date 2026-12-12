import { memo } from 'react';
import { workspaceIcons, type WorkspaceIconName } from './assets/workspace-icons.tsx';

export type { WorkspaceIconName } from './assets/workspace-icons.tsx';
export const WorkspaceIcon = memo(function WorkspaceIcon({ name, size = 16, className }: {
  name: WorkspaceIconName; size?: number; className?: string;
}) {
  const Icon = workspaceIcons[name];
  return <Icon aria-hidden="true" focusable="false" width={size} height={size} className={className} />;
});
