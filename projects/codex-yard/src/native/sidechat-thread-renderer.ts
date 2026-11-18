/** Bridge the pinned UI to persistent app-server attachments. Upstream files
 * stay byte-for-byte intact; application behavior lives in TypeScript/React. */
export function adaptSidechatThreads(path: string, content: Buffer): Buffer {
  const edits: [string, string][] = [];
  if (path === '/assets/app-initial-a68277f60b93.js') {
    edits.push(
      ['instructionOverrides:o,parentNavigationPath:s}){if(ws(i))',
        'instructionOverrides:o,parentNavigationPath:s,displayTitle:yardTitle}){if(ws(i))'],
      ['parentNavigationPath:`${e.value.pathname}${e.value.search??``}`}),j=',
        'parentNavigationPath:`${e.value.pathname}${e.value.search??``}`,displayTitle:S}),j='],
      ['collaborationMode:a,ephemeral:!0,addForkedSyntheticItem:!1,developerInstructions:',
        'collaborationMode:a,ephemeral:!1,attachToSource:!0,addForkedSyntheticItem:!1,developerInstructions:'],
      ['...t.ephemeral?{ephemeral:!0}:{}},d;if(n.isLocalExecutionHost',
        '...t.ephemeral?{ephemeral:!0}:{},...t.attachToSource?{attachToSource:!0,ephemeral:!1}:{}},d;if(n.isLocalExecutionHost'],
      ['Scheduled updates can’t run in temporary side chats. If the user asks for a recurring monitor here, explain that they should open the main chat or start a new chat, then set up the schedule there. Do not claim scheduled updates were set up in this side chat. Scheduling for another chat or a standalone task remains available.',
        'This side chat is saved under its parent chat. Closing its panel preserves its history and any running task.'],
      ['sideConversationParentNavigationPath:s});return{conversationId:u.conversationId,hostId:i,creation:',
        'sideConversationParentNavigationPath:s});await qh(e,i).setThreadTitle(u.conversationId,yardTitle??`侧边对话`).catch(error=>{e.get(yc).danger(`侧边对话已保存，标题设置失败：${ri(error)}`,{errorAnalytics:{toastId:`yard.sideChat.titleFailed`}})});return{conversationId:u.conversationId,hostId:i,creation:'],
      // Live reads/resumes must not reinsert a child into the flat root list.
      ['!this.isConversationSuppressed(e.id)&&e.ephemeral!==!0&&e.sideConversation!==!0',
        '!this.isConversationSuppressed(e.id)&&!window.workbenchSidechatThreads.isAttached(this.params.hostId,e.id)&&e.ephemeral!==!0&&e.sideConversation!==!0'],
      ['!this.isConversationSuppressed(e.conversationId)&&this.conversations.get(e.conversationId)?.sideConversation!==!0',
        '!this.isConversationSuppressed(e.conversationId)&&!window.workbenchSidechatThreads.isAttached(this.params.hostId,e.conversationId)&&this.conversations.get(e.conversationId)?.sideConversation!==!0'],
      // Cache eviction also interrupts a running conversation. A saved side
      // panel only closes its tab; the backend continues to own the work.
      ['async function vbl(e,t,n,{forgetHistoryFirst:r=!1}={}){try{',
        'async function vbl(e,t,n,{forgetHistoryFirst:r=!1}={}){if(window.workbenchSidechatThreads.isAttached(t,n))return!0;try{'],
      ['onBeforeClose:e=>Zyl(e,b,h,r.durable==null&&l&&(e.get(wor,s)??0)>0)',
        'onBeforeClose:e=>Zyl(e,b,h,r.durable==null&&!window.workbenchSidechatThreads.isAttached(u,s)&&l&&(e.get(wor,s)??0)>0)'],
      // Use the renderer's actual navigation, archive and rename controls for
      // Summary children. Leave every original sidebar row intact.
      ['function RRc(e){let t=(0,VRc.c)(2)',
        'window.workbenchSidechatRow=props=>{GRc();return(0,b4.jsx)(RRc,props)};function RRc(e){let t=(0,VRc.c)(2)'],
    );
  } else if (path === '/assets/local-conversation-thread-a5549d2fbc3c.js') {
    edits.push([
      'description:(0,yA.jsx)(W,{id:`localConversation.sideChat.empty.description`,defaultMessage:`Side chats are temporary and disappear when you close the app.`,description:`Explains that ephemeral side chats disappear when the app is closed`})',
      'description:window.workbenchSidechatThreads.isAttached(r,t)?`侧边对话已保存在父对话的 Summary 中，关闭面板后仍可打开。`:(0,yA.jsx)(W,{id:`localConversation.sideChat.empty.description`,defaultMessage:`Side chats are temporary and disappear when you close the app.`,description:`Explains that ephemeral side chats disappear when the app is closed`})',
    ], [
      'function OT(e){let t=(0,AT.c)(59)',
      'function OT(e){let scope=ue(ml),conversationId=scope.value.routeKind===`local-thread`?scope.value.conversationId:null,hostId=R($i,conversationId)??`local`,isVisible=Bh()&&!e.isHidden;return(0,MT.jsxs)(MT.Fragment,{children:[(0,MT.jsx)(YardNativeSummary,e),conversationId?window.workbenchSidechatSummary({hostId,conversationId,isVisible,components:Z,list:params=>Fs(scope,hostId).sendRequest(`thread/list`,params),renderChild:window.workbenchSidechatRow}):null]})}function YardNativeSummary(e){let t=(0,AT.c)(59)',
    ]);
  } else return content;
  let source = content.toString('utf8');
  for (const [before, after] of edits) {
    if (source.split(before).length !== 2) throw new Error('侧边对话适配与固定界面版本不匹配：' + path);
    source = source.replace(before, after);
  }
  return Buffer.from(source);
}
