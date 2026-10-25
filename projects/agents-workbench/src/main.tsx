import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Workbench } from './Workbench.tsx';

const container = document.getElementById('root');
if (!container) throw new Error('缺少工作台挂载节点。');
flushSync(() => createRoot(container).render(<Workbench />));

// The existing protocol controllers attach after React commits the shell.
// Their mutable DOM is confined to the explicit integration slots.
await import('../public/app.mjs');
