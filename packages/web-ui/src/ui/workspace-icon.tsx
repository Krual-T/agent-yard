import { activityIcons } from '../assets/activity-icons.tsx';
import { memo } from 'react';
import { workspaceIcons, type WorkspaceIconName } from '../assets/workspace-icons.tsx';

export type { WorkspaceIconName } from '../assets/workspace-icons.tsx';
export const WorkspaceIcon = memo(function WorkspaceIcon({ name, size = 16, className }: {
  name: WorkspaceIconName; size?: number; className?: string;
}) {
  if (Object.hasOwn(activityIcons, name)) {
    const { viewBox, paths } = activityIcons[name as keyof typeof activityIcons];
    return <svg data-yard-icon={name} viewBox={viewBox} width={size} height={size} className={className}
      fill="currentColor" aria-hidden="true" focusable="false">{paths}</svg>;
  }
  const Icon = workspaceIcons[name as keyof typeof workspaceIcons];
  const filled = name === 'mentionPlugin';
  return <Icon data-yard-icon={name} strokeWidth={name === 'runningSpinner' ? 3 : name === 'addContext' ? 2.4 : size <= 14 ? 2 : 1.75}
    fill={filled ? 'currentColor' : 'none'} aria-hidden="true" focusable="false" width={size} height={size} className={className} />;
});
