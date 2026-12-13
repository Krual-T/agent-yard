import { memo } from 'react';
import { workspaceIcons, type WorkspaceIconName } from '../assets/workspace-icons.tsx';

export type { WorkspaceIconName } from '../assets/workspace-icons.tsx';
export const WorkspaceIcon = memo(function WorkspaceIcon({ name, size = 16, className }: {
  name: WorkspaceIconName; size?: number; className?: string;
}) {
  const Icon = workspaceIcons[name];
  const filled = name === 'mentionPlugin' || name === 'toolStop';
  return <Icon data-yard-icon={name} strokeWidth={name === 'runningSpinner' ? 3 : name === 'addContext' ? 2.4 : size <= 14 ? 2 : 1.75}
    fill={filled ? 'currentColor' : 'none'} aria-hidden="true" focusable="false" width={size} height={size} className={className} />;
});
