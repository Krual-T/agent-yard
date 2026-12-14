import { Fragment } from 'react';
import { SidebarProfile } from './sidebar-profile.tsx';
import { Blocks, CalendarClock, GitPullRequest, House, Network, Send, Settings } from 'lucide-react';
import { boundFeishu, feishuRoute, feishuSettingsRoute, useFeishu } from '../integrations/feishu/feishu-connection.tsx';
import { codeupRoute, codeupSettingsRoute, useCodeup } from '../integrations/codeup/codeup-connection.tsx';

export function ActivityRail({ page, chat, navigate }: { page?: string; chat: string; navigate(route: string): void }) {
  const feishu = boundFeishu(useFeishu().status);
  const codeup = useCodeup().status;
  const items = [
    { label: 'Agent Yard', route: chat, Icon: House, current: !page },
    { label: 'Feishu', route: feishu ? feishuRoute : feishuSettingsRoute, Icon: Send, current: page?.startsWith(feishuRoute) || page === feishuSettingsRoute },
    { label: 'Codeup', route: codeup && codeup.state !== 'disconnected' ? codeupRoute : codeupSettingsRoute, Icon: GitPullRequest, current: page?.startsWith(codeupRoute) || page === codeupSettingsRoute },
    { label: 'Plugins', route: '/plugins', Icon: Blocks, current: /^\/(plugins|skills)/.test(page ?? '') },
    { label: 'Scheduled', route: '/automations', Icon: CalendarClock, current: page?.startsWith('/automations') },
    { label: '端口转发管理', route: '/settings/connections', Icon: Network, current: page?.startsWith('/settings/connections') },
    { label: 'Settings', route: '/settings/general-settings', Icon: Settings, current: page?.startsWith('/settings') && !page.startsWith('/settings/connections') && page !== codeupSettingsRoute && page !== feishuSettingsRoute },
  ];
  return <nav className="yard-rail" data-app-navigation-rail="" aria-label="Workspace navigation">
    {items.map(({ label, route, Icon, current }) => <Fragment key={label}>
      {Icon === Settings && <SidebarProfile navigate={navigate} />}
      <a aria-label={label} title={label}
      href={'/?initialRoute=' + encodeURIComponent(route)} aria-current={current ? 'page' : undefined}
      onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
        event.preventDefault();
        navigate(route);
      }}>
      {Icon === House ? <svg className="yard-home" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
        fill={current ? 'currentColor' : 'none'} stroke={current ? 'none' : 'currentColor'} strokeWidth={1.7} strokeLinejoin="round">
        <path d="M2 10.2a2 2 0 0 1 .7-1.52l8-6.85a2 2 0 0 1 2.6 0l8 6.85a2 2 0 0 1 .7 1.52V19a3 3 0 0 1-3 3h-4v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8H5a3 3 0 0 1-3-3Z" />
      </svg> : current && Icon === CalendarClock ? <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M4 3h3V1h2v2h6V1h2v2h2q3 0 3 3v4a8 8 0 0 0-12 12H5q-3 0-3-3V6q0-3 2-3Z" />
        <circle cx="16" cy="16" r="6.5" />
        <path d="M16 12v4l2.5 2M3 8h14" stroke="var(--color-surface-secondary)" strokeWidth="1.6" fill="none" />
      </svg> : <Icon size={20} strokeWidth={1.7} aria-hidden="true" />}
    </a></Fragment>)}
  </nav>;
}
