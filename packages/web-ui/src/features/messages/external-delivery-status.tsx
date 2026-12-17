import type { ReactNode } from 'react';
import { record } from '@agent-yard/protocol';

const labels: Record<string, string> = {
  accepted: '{provider} message accepted',
  incoming: 'Sent from {provider}',
  sent: 'Sent to {provider}',
  failed: 'Not sent to {provider}',
  unknown: '{provider} delivery unconfirmed',
};

function providerLabel(provider: string) {
  if (!provider) return '';
  if (provider === 'imessage') return 'iMessage';
  if (provider === 'whatsapp') return 'WhatsApp';
  if (provider === 'tibro') return 'Tibro';
  if (provider === 'phone' || provider === 'rcs') return provider;
  return provider.charAt(0).toUpperCase() + provider.slice(1);
}

function slackChannelLink(channel: Record<string, unknown>, state: string, children: ReactNode) {
  const id = typeof channel.id === 'string' ? channel.id : '';
  if (!/^[CDG][A-Z0-9]+$/.test(id)) return children;
  const query = new URLSearchParams({ channel: id });
  const teamId = typeof channel.teamId === 'string' ? channel.teamId : '';
  if (teamId) query.set('team', teamId);
  return <a className="yard-source-external-link" href={`https://slack.com/app_redirect?${query}`}
    target="_blank" rel="noreferrer">{children}</a>;
}

/** fIHL.Q: delivery status line rendered before the assistant body. */
export function ExternalDeliveryStatus({ delivery }: { delivery?: unknown }) {
  const value = record(delivery);
  const provider = typeof value.provider === 'string' ? value.provider : '';
  const state = typeof value.state === 'string' ? value.state : '';
  if (!provider || !state) return null;
  const delivered = state === 'incoming' || state === 'sent';
  if (provider === 'tibro' && delivered) return null;
  const template = labels[state];
  if (!template) return null;
  const providerText = providerLabel(provider);
  let content: ReactNode = template.replace('{provider}', providerText);
  const channel = record(value.channel);
  if (provider === 'slack' && delivered && typeof channel.id === 'string' && channel.id) {
    const destination = channel.id.startsWith('D') ? 'DM' : /^[CG]/.test(channel.id) ? `#${channel.id}` : 'Slack';
    content = slackChannelLink(channel, state, destination);
  }
  return <div className="yard-source-external-delivery" role="status" data-markdown-copy="exclude">
    {content}
  </div>;
}
