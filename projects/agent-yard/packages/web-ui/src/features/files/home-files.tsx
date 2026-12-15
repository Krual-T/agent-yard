import { useEffect, useState } from 'react';
import { readProjectFolders } from '../../platform/host.ts';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { WorkspaceFiles } from './workspace-files.tsx';

export function HomeFiles({ scope, projectId, hostId, ready }: { scope?: string; projectId?: string; hostId: string; ready: boolean }) {
  const [open, setOpen] = useState(false);
  const [root, setRoot] = useState<string>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (!open || !projectId || root) return;
    let live = true;
    setError(undefined);
    void readProjectFolders(hostId, projectId).then(({ roots }) => {
      if (!live) return;
      if (roots[0]) setRoot(roots[0]);
      else setError('This project has no source folder.');
    }, () => { if (live) setError('Could not load project folders.'); });
    return () => { live = false; };
  }, [open, projectId, hostId, root]);

  if (!scope) return null;
  return <>
    <button type="button" className="yard-source-home-side-toggle"
      aria-label="Toggle side panel" title="Toggle side panel" aria-pressed={open} disabled={!ready}
      onClick={() => setOpen(!open)}><WorkspaceIcon name={open ? 'sidebar' : 'sidebarClosed'} className="rotate-180" /></button>
    <aside className="yard-source-home-side" aria-label="Side panel" hidden={!open}>
      <header>Files</header>
      {root ? <WorkspaceFiles root={root} hostId={hostId} /> :
        <p role="status">{projectId ? error ?? 'Loading folders…' : 'Select a project to browse files.'}</p>}
    </aside>
  </>;
}
