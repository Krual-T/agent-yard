/** The fixed loader's dynamic-import hints include chunks the selected route
 * never imports. Let native ESM fetch JavaScript dependencies as they are used;
 * retain CSS hints, since the JavaScript module graph does not load styles. */
export function adaptStartupModule(path: string, content: Buffer): Buffer {
  if (path === '/assets/app-initial-a68277f60b93.js') {
    // Host services still initialize first. The existing route Suspense handles
    // its module promise, allowing root providers/configuration to start now.
    const before = 'await oRu(),SPi(),uRu(),!gRu&&!_Ru&&e!=null&&await e,dRu()';
    const after = 'await oRu(),performance.mark("workbench-host-services-initialized"),!gRu&&!_Ru&&window.workbenchPersistedStateStartup?.prepare(iEu(),vJt),SPi(),uRu(),dRu()';
    let source = content.toString('utf8');
    if (source.split(before).length !== 2) throw new Error('启动适配与固定界面版本不匹配');
    source = source.replace(before, after);
    for (const [from, to] of [
      ['[a,o]=(0,pEu.useState)(hEu)', '[a,o]=(0,pEu.useState)(()=>hEu||window.workbenchPersistedStateStartup?.isHydrated(r)===true)'],
      ['[s,c]=(0,pEu.useState)(`pending`)', '[s,c]=(0,pEu.useState)(()=>window.workbenchPersistedStateStartup?.isHydrated(r)===true&&pTt()===`host`?(Ky()?`enabled`:`disabled`):`pending`)'],
      ['l=()=>iEu(r)', 'l=()=>window.workbenchPersistedStateStartup?.get(r)??iEu(r)'],
    ]) {
      if (source.split(from).length !== 2) throw new Error('启动适配与固定界面版本不匹配');
      source = source.replace(from, to);
    }
    return Buffer.from(source);
  }
  if (path !== '/assets/app-shared-61271c39e3c5.js') return content;
  const before = 'if(t=ote(t,n),t=s(t),t in th)return;th[t]=!0;let r=t.endsWith(`.css`)';
  const after = 'if(t=ote(t,n),t=s(t),t in th||!t.endsWith(`.css`))return;th[t]=!0;let r=t.endsWith(`.css`)';
  const source = content.toString('utf8');
  if (source.split(before).length !== 2) throw new Error('启动适配与固定界面版本不匹配');
  return Buffer.from(source.replace(before, after));
}
