import { Check, ChevronDown } from 'lucide-react';
import * as React from 'react';
import { ToolMenu, ToolMenuItem } from '../../ui/new-tab-tools.tsx';

export function SidebarProduct({ navigate }: { navigate(route: string): void }) {
  const id = React.useId();

  return <>
    <ToolMenu align="start" label="Switch mode" className="yard-source-product-menu" triggerButton={
      <button type="button" id={id} className="yard-source-product-trigger" aria-label="Switch mode, current mode: Codex">
        <img alt="" width="22" height="22" src="/brand/icon.svg" />
        <span className="yard-source-brand-wide">Agent Yard</span><span className="yard-source-brand-compact">Yard</span>
        <ChevronDown size={12} className="text-tertiary" aria-hidden="true" />
      </button>
    }>
      <ToolMenuItem onSelect={() => navigate('/settings/connections')}><span>端口转发管理</span><small>连接远程服务到你的设备</small></ToolMenuItem>
      <ToolMenuItem onSelect={() => {}}><span className="font-openai-sans">Codex</span><small>Build, debug, and ship</small><Check size={14} aria-label="Current mode" /></ToolMenuItem>
    </ToolMenu>
  </>;
}
