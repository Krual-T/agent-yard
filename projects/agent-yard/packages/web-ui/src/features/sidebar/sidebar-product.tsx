import { Blocks, CalendarClock, GitPullRequest, Network, Send, Settings } from 'lucide-react';
import { boundFeishu, feishuRoute, feishuSettingsRoute, useFeishu } from '../integrations/feishu/feishu-connection.tsx';
import { codeupRoute, codeupSettingsRoute, useCodeup } from '../integrations/codeup/codeup-connection.tsx';

export function ActivityRail({ page, chat, navigate }: { page?: string; chat: string; navigate(route: string): void }) {
  const feishu = boundFeishu(useFeishu().status);
  const codeup = useCodeup().status;
  const items = [
    { label: 'Agent Yard', route: chat, Icon: null, current: !page },
    { label: 'Feishu', route: feishu ? feishuRoute : feishuSettingsRoute, Icon: Send, current: page?.startsWith(feishuRoute) },
    { label: 'Codeup', route: codeup && codeup.state !== 'disconnected' ? codeupRoute : codeupSettingsRoute, Icon: GitPullRequest, current: page?.startsWith(codeupRoute) },
    { label: 'Plugins', route: '/plugins', Icon: Blocks, current: /^\/(plugins|skills)/.test(page ?? '') },
    { label: 'Scheduled', route: '/automations', Icon: CalendarClock, current: page?.startsWith('/automations') },
    { label: '端口转发管理', route: '/settings/connections', Icon: Network, current: page?.startsWith('/settings/connections') },
    { label: 'Settings', route: '/settings/general-settings', Icon: Settings, current: page?.startsWith('/settings') && !page.startsWith('/settings/connections') },
  ];
  return <nav className="yard-rail" data-app-navigation-rail="" aria-label="Workspace navigation">
    {items.map(({ label, route, Icon, current }) => <a key={label} aria-label={label} title={label}
      href={'/?initialRoute=' + encodeURIComponent(route)} aria-current={current ? 'page' : undefined}
      onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
        event.preventDefault();
        navigate(route);
      }}>
      {Icon ? <Icon size={19} strokeWidth={1.65} /> : <img src="/brand/icon.svg" alt="" width={24} height={24} />}
    </a>)}
  </nav>;
}
