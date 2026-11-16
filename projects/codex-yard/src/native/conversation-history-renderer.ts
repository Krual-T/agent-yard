/** Versioned boundary for the pinned renderer. Keep its history store, merge
 * policy, cursors, stream ownership and activity UI; only change when and how
 * much history is read. The original upstream snapshot stays untouched. */
export function adaptConversationHistory(path: string, content: Buffer): Buffer {
  const edits: [string, string][] = path === '/assets/app-initial-a68277f60b93.js' ? [
    // Native conversations can use the same bounded history topology as cloud
    // conversations. Neither restoring a runtime nor reading settings is a
    // prerequisite for showing persisted messages.
    ['R=E&&L&&(a.useBoundedCloudHistory===!0||x.threadAccess!==`shared`),z=a.useBoundedCloudHistory?1:5',
      'R=L&&(E?(a.useBoundedCloudHistory===!0||x.threadAccess!==`shared`):e.supportsPaginatedThreadHistory()),z=E?(a.useBoundedCloudHistory?1:5):3'],
    // Sidebar metadata contains a placeholder turn with no turnId. It must not
    // suppress the early history read. Preserve optimistic/in-progress turns.
    ['re=!E&&L&&e.supportsPaginatedThreadHistory()&&px(M).length===0',
      're=!E&&L&&e.supportsPaginatedThreadHistory()&&!px(M).some(e=>e.turnId!=null||e.status===`inProgress`)'],
    ['re&&ie.then(async t=>{t?.thread.historyMode===`paginated`&&c()&&await y9t(e,{conversationId:f,initialPage:!0,isCurrentResumeAttempt:()=>!ne&&c()&&e.getStreamRole(f)?.role!==`follower`,mapThreadTurns:o.mapThreadTurns,requestOptions:te,thread:t.thread,turnMergePolicy:o.turnMergePolicy,workspaceRoots:g})})',
      'let yardEarlyHistory;re&&ie.then(t=>{if(t&&c()){e.updateConversationState(f,e=>{e.boundedCloudHistory=!0});return yardEarlyHistory=A4t(e,{conversationId:f,cwd:t.thread.cwd,isCurrent:()=>c()&&e.getStreamRole(f)?.role!==`follower`,mapThreadTurns:o.mapThreadTurns,options:{limit:3,itemsView:`summary`,requestOptions:te},permissions:Xr(g),reasoningEffort:h,threadStartKind:x?.threadStartKind,turnMergePolicy:o.turnMergePolicy})}})'],
    ['let Te=we?A4t(', 'let Te=yardEarlyHistory??(we?A4t('],
    ['turnMergePolicy:o.turnMergePolicy}):null;Te?.then(', 'turnMergePolicy:o.turnMergePolicy}):null);Te?.then('],
    ['async readThreadTurnsPage(e,t){let n=Qr(e)',
      'async readThreadTurnsPage(e,t){if(t.itemsView===`summary`&&!this.client.isCloudHost&&this.client.supportsPaginatedThreadHistory())return window.workbenchReadConversationSummary(this.client.sendRequest.bind(this.client),e,t);let n=Qr(e)'],
    // Explicit full-history consumers (export, search, follow-up context) keep
    // their full reads. Resuming an ordinary chat never drains old tool logs.
    ['drainRemainingHistory:!0,completeRequest:e=>e', 'drainRemainingHistory:!1,completeRequest:e=>e'],
    ['if(t.turnId!=null)return this.itemPagination.loadTurnItems(e,t.turnId,!1);if((this.client.isCloudHost',
      'if(t.turnId!=null)return this.itemPagination.loadTurnItems(e,t.turnId,!1);if(!this.client.isCloudHost&&n?.boundedCloudHistory===!0)return this.loadConversationTurns(e,!1,`summary`);if((this.client.isCloudHost'],
  ] : path === '/assets/local-conversation-turn-981410324fed.js' ? [
    ['t[245]=vo):vo=t[245],vo}',
      't[245]=vo):vo=t[245],_?.itemsPagination?.hasLoadedOldest===!1&&u!==`durable`?window.workbenchHistoryActivity(vo,()=>Xt(Ve,u).loadOlderConversationTurnsPage(l,{turnId:_.turnId})):vo}'],
  ] : path === '/assets/local-conversation-thread-a5549d2fbc3c.js' ? [
    // The virtualized list already distinguishes layout from user scrolling.
    // Apply its existing user-scroll guard to local and SSH chats as well.
    ['c=aO({requireUserScroll:n,fetchBoundary:', 'c=aO({requireUserScroll:!0,fetchBoundary:'],
    // The outer scroll container can also request a page to fill a short
    // viewport. Keep that automatic fill for cloud threads only.
    ['autoLoadHistory:Mt,loadPastHiddenHistoryPages:', 'autoLoadHistory:l===`durable`&&Mt,loadPastHiddenHistoryPages:'],
  ] : [];
  if (!edits.length) return content;
  let source = content.toString('utf8');
  for (const [before, after] of edits) {
    if (source.split(before).length !== 2) throw new Error('会话历史适配与固定界面版本不匹配：' + path);
    source = source.replace(before, after);
  }
  return Buffer.from(source);
}
