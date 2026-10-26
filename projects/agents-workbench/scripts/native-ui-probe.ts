import { createServer } from 'node:http';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

// Runs the installed renderer with fixture host data only. Node 24+.
// It never connects to a real Codex backend or reads user conversations.
const { values } = parseArgs({ options: {
  archive: { type: 'string', default: '/usr/lib/chatgpt/resources/app.asar' },
  'asar-module': { type: 'string', default: '@electron/asar' },
  'playwright-module': { type: 'string', default: 'playwright-core' },
  browser: { type: 'string' },
  output: { type: 'string' },
  port: { type: 'string', default: '0' },
  serve: { type: 'boolean', default: false },
} });
const archive = values.archive;
const { extractFile } = await import(values['asar-module']) as {
  extractFile(archive: string, member: string): Buffer;
};
const version = JSON.parse(extractFile(archive, 'package.json').toString()).version;
if (version !== '26.1013.40934') {
  throw new Error('This probe supports Codex 26.1013.40934; found ' + version);
}
const port = Number(values.port);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid --port');
// Resolve verification tools before opening the server, so a missing dependency exits cleanly.
const chromium = values.serve ? null : (await import(values['playwright-module'])).chromium;
const browser = chromium ? await chromium.launch({executablePath:values.browser,headless:true}) : null;

const assets = new Map<string, Buffer>();
const served: { path: string; bytes: number }[] = [];
const server = createServer((request, response) => {
  const path = new URL(request.url!, 'http://probe').pathname;
  response.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'self' blob:; img-src 'self' data: blob:; media-src 'self' data: blob:; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; worker-src 'self' blob:");
  response.setHeader('Cache-Control', 'no-store');
  if (path === '/probe-host.js') {
    response.writeHead(200, { 'Content-Type': 'text/javascript' });
    response.end('(' + installProbe.toString() + ')();');
    return;
  }
  const member = path === '/' ? 'webview/index.html' : 'webview' + decodeURIComponent(path);
  if (member.includes('..') || !member.startsWith('webview/')) { response.writeHead(404); response.end(); return; }
  try {
    let content = assets.get(member);
    if (!content) { content = extractFile(archive, member); assets.set(member, content); }
    const type = member.endsWith('.html') ? 'text/html' : /\.(?:js|mjs)$/.test(member) ? 'text/javascript'
      : member.endsWith('.css') ? 'text/css' : member.endsWith('.svg') ? 'image/svg+xml'
        : member.endsWith('.woff2') ? 'font/woff2' : member.endsWith('.png') ? 'image/png' : 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': type });
    response.end(member.endsWith('.html') ? content.toString().replace('<script type="module"', '<script src="/probe-host.js"></script><script type="module"') : content);
    served.push({path,bytes:content.length});
  } catch { response.writeHead(404); response.end(); }
});
await new Promise<void>((resolve, reject) => {
  server.once('error', reject);
  server.listen(port, '127.0.0.1', resolve);
}).catch(async error => { await browser?.close(); throw error; });
const base = 'http://127.0.0.1:' + (server.address() as import('node:net').AddressInfo).port;
if (values.serve) {
  console.log(JSON.stringify({url:base,mode:'isolated fixture; no real backend or credentials'}));
  await new Promise<void>(()=>{});
}
const outputDirectory = values.output ?? await mkdtemp(join(tmpdir(), 'agents-native-ui-'));
await mkdir(outputDirectory, { recursive: true });
const output = (name: string) => join(outputDirectory, name);
const context = await browser!.newContext({viewport:{width:1440,height:960}});
const page = await context.newPage();
const errors: string[] = [], consoleEntries: {type:string;text:string}[] = [], blocked: string[] = [];
page.on('pageerror', e=>errors.push(e.stack || e.message));
page.on('console', m=>consoleEntries.push({type:m.type(),text:m.text().slice(0,2000)}));
await context.route('**/*', async route=>{
  const url=route.request().url();
  if (url.startsWith(base+'/') || /^(?:data|blob):/.test(url)) await route.continue();
  else { blocked.push(new URL(url).origin); await route.abort(); }
});
function installProbe() {
  const calls: unknown[] = [];
  const threadId='00000000-0000-7000-8000-000000000085';
  const turn={id:'probe-turn',rootTurnId:'probe-turn',status:'completed',error:null,startedAt:1700000000,completedAt:1700000001,durationMs:1000,itemsView:'full',items:[
    {id:'probe-user',type:'userMessage',content:[{type:'text',text:'Verify the original conversation renderer.',text_elements:[]}]},
    {id:'probe-answer',type:'agentMessage',text:'## Native renderer\n\nThis answer uses the **original React components**.\n\n```typescript\nconst reused = true;\n```',phase:'final_answer',memoryCitation:null,delivery:null,questions:null},
  ]};
  const thread={id:threadId,sessionId:threadId,name:'Native UI verification',preview:'Verify the original conversation renderer.',cwd:'/isolated',modelProvider:'fixture',model:'fixture-model',reasoningEffort:'high',createdAt:1700000000,updatedAt:1700000001,recencyAt:null,status:{type:'idle'},path:null,ephemeral:false,forkedFromId:null,parentThreadId:null,section:null,sectionEnteredAt:null,projectId:null,historyMode:'paginated',cliVersion:'0.142.0-alpha.6',originator:null,source:'appServer',threadSource:null,agentNickname:null,agentRole:null,gitInfo:null,turns:[]};
  Object.assign(window, {
    __probeCalls:calls, codexWindowType:'electron',
    electronBridge: {
      windowType:'electron', getPreloadStartedAtMs:()=>performance.timeOrigin,
      getSystemThemeVariant:()=>'light', subscribeToSystemThemeVariant:()=>()=>{},
      getBuildFlavor:()=>'prod', getDesktopUserAgent:()=>'Codex Desktop/26.1013.40934 (X11; Linux; x64)',
      getAppSessionId:()=>'isolated-webview-probe', isDeviceCheckSupported:()=>false, isIntelMacBuild:()=>false,
      getSentryInitOptions:()=>({appVersion:'26.1013.40934',environment:'isolated',codexAppSessionId:'isolated-webview-probe',dsn:''}),
      getInitialSidebarBootstrap:()=>null,
      getSharedObjectSnapshotValue:(key:string)=>{
        calls.push({kind:'shared-object-read',key});
        return key==='host_config'?{id:'local',kind:'local'}:undefined;
      },
      sendMessageFromView:async(message:{type:string;requestId?:string;url?:string;request?:{id:string;method:string};hostId?:string})=>{
        calls.push({kind:'message',message});
        if(message.type==='persisted-atom-sync-request') {
          window.postMessage({type:'persisted-atom-sync',state:{'electron:onboarding-projectless-completed':true},canWritePrimaryWindowTabPersistence:false},location.origin);
        } else if(message.type==='ready') {
          window.postMessage({type:'codex-app-server-connection-changed',hostId:'local',state:'connected'},location.origin);
          window.postMessage({type:'codex-app-server-initialized',hostId:'local',appServerVersion:'0.142.0-alpha.6',installedCodexVersion:'0.142.0-alpha.6'},location.origin);
        } else if(message.type==='fetch') {
          const endpoint=message.url?.split('/').at(-1);
          const responses:Record<string,unknown>={
            'get-settings':{values:{},configuredValues:{}},
            'get-global-state':{},
            'os-info':{platform:'linux',osVersion:'isolated',osRelease:'isolated',isSystemBackdropSupported:false,isVsCodeRunningInsideWsl:false,isCodexRunningInsideWsl:false},
            'codex-home':{codexHome:'/isolated/.codex'},
            'is-copilot-api-available':{available:false},
            'get-copilot-api-proxy-info':null,
            'mcp-codex-config':{config:{}},
            'developer-instructions':{instructions:'Isolated UI verification. No real tasks or credentials.'},
            'workspace-root-options':{roots:[]},
            'locale-info':{ideLocale:'en-US',systemLocale:'en-US'},
            'inbox-items':{items:[],unreadRunCounts:{total:0,unreadRuns:[]}},
            'list-automations':{items:[]},
            'projectless-workspace-root':{workspaceRoot:'/isolated'},
            'codex-command-keymap-state':{bindings:[],keymapPath:null,supported:true},
          };
          const result=responses[endpoint??''];
          window.postMessage({type:'fetch-response',requestId:message.requestId,...(Object.hasOwn(responses,endpoint??'')?{responseType:'success',status:200,headers:{},body:result}:{responseType:'error',status:404,error:'Unsupported in isolated probe: '+endpoint})},location.origin);
        } else if(message.type==='mcp-request'&&message.request) {
          const request=message.request;
          const results:Record<string,unknown>={
            'config/read':{config:{model:'fixture-model',model_provider:'fixture',model_reasoning_effort:'high',approval_policy:'never',sandbox_mode:'danger-full-access',service_tier:null},origins:{},layers:null},
            'remoteControl/status/read':{status:'disabled'},
            'account/read':{account:{type:'apiKey'},requiresOpenaiAuth:false},
            'getAuthStatus':{authMethod:'apikey',authToken:null,requiresOpenaiAuth:false},
            'configRequirements/read':{requirements:null},
            'experimentalFeature/list':{data:[],nextCursor:null},
            'thread/list':{data:message.hostId==='local'?[thread]:[],nextCursor:null},
            'thread/read':{thread:{...thread,turns:[turn]}},
            'thread/resume':{thread,model:'fixture-model',modelProvider:'fixture',reasoningEffort:'high',approvalPolicy:'never',sandbox:{type:'dangerFullAccess'},serviceTier:null},
            'thread/turns/list':{data:[turn],nextCursor:null,backwardsCursor:null},
            'thread/items/list':{data:turn.items.map(item=>({turnId:turn.id,item,startedAtMs:null,completedAtMs:null})),nextCursor:null,backwardsCursor:null},
            'thread/loaded/list':{data:[threadId]},
            'thread/goal/get':{goal:null},
            'thread/queue/list':{data:[],nextCursor:null},
            'mcpServerStatus/list':{data:[],nextCursor:null},
            'model/list':{data:[{id:'fixture-model',model:'fixture-model',displayName:'Fixture model',description:'Isolated UI fixture',isDefault:true,supportedReasoningEfforts:[{reasoningEffort:'high',description:'High'}]}],nextCursor:null},
            'plugin/installed':{data:[],plugins:[]},
            'collaborationMode/list':{data:[{name:'Default',mode:'default',model:null,reasoning_effort:null},{name:'Plan',mode:'plan',model:null,reasoning_effort:null}]},
            'permissionProfile/list':{data:[':read-only',':workspace',':danger-full-access'].map(id=>({id,description:null,allowed:true})),nextCursor:null},
            'skills/list':{data:[{cwd:'/isolated',skills:[{name:'fixture-skill',path:'/isolated/skills/fixture/SKILL.md',description:'Isolated skill for checking the original candidate preview.',scope:'user',enabled:true,interface:{displayName:'Fixture skill',shortDescription:'Check the original skill preview'}}],errors:[]}]},
            'app/list':{data:[],nextCursor:null},
          };
          window.postMessage({type:'mcp-response',hostId:message.hostId,message:{id:request.id,...(request.method in results?{result:results[request.method]}:{error:{code:-32601,message:'Unsupported in isolated probe: '+request.method}})}},location.origin);
        }
      },
      sendWorkerMessageFromView:async(worker:string,message:unknown)=>{calls.push({kind:'worker',worker,message});},
      subscribeToWorkerMessages:(worker:string)=>{calls.push({kind:'worker-subscribe',worker}); return ()=>{};},
      acknowledgeChunkedMessage:()=>{},getPathForFile:()=>null,startFileDrag:()=>false,startLinkDrag:()=>{},
      showContextMenu:async()=>{}, getFastModeRolloutMetrics:async()=>null,triggerSentryTestError:async()=>{},
    },
  });
  window.addEventListener('message',async e=>{
    if(e.data?.type==='connect-app-host'){
      calls.push({kind:'app-host-connect'});
      const port=e.data.port as MessagePort;
      port.addEventListener('message',m=>{calls.push({kind:'app-host-message',message:m.data});});
      try {
        const original = await import('/assets/app-shared-61271c39e3c5.js');
        class ProbeAppInfo extends original.Eot {
          get() { calls.push({kind:'app-info'}); return {version:'26.1013.40934',buildFlavor:'prod',systemName:'Linux',systemVersion:'isolated'}; }
        }
        class ProbeHost extends original.Eot {
          get services() { calls.push({kind:'host-services'}); return {appInfo:new ProbeAppInfo(),requestUserInputAutoResolution:{}}; }
          onRpcBroken() { calls.push({kind:'rpc-broken-subscribe'}); }
        }
        original.kot(port,new ProbeHost());
        calls.push({kind:'host-attached'});
      } catch(error) { calls.push({kind:'host-error',message:String(error)}); }
    }
  });
}
try {
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForTimeout(12000);
  const state = await page.evaluate(()=>({text:document.body.innerText.slice(0,12000),html:document.querySelector('#root')?.innerHTML.slice(0,12000),calls:Reflect.get(window,'__probeCalls')}));
  await page.screenshot({path:output('native-webview-host.png')});
  await writeFile(output('native-webview-host.json'),JSON.stringify({base,served,errors,consoleEntries,blocked,state},null,2));
  const observations:Record<string,unknown>[]=[];
  try {
    const editor=page.locator('[contenteditable="true"]:visible').first();
    await editor.fill('/'); await page.waitForTimeout(1000);
    observations.push({step:'slash',text:await page.locator('body').innerText()});
    await page.screenshot({path:output('native-slash.png')});
    await editor.fill('$'); await page.waitForTimeout(1200);
    observations.push({step:'skills',text:await page.locator('body').innerText()});
    await page.screenshot({path:output('native-skills.png')});
    await editor.press('ArrowDown'); await editor.press('Enter');
    observations.push({step:'skill-keyboard-selection',html:await editor.innerHTML()});
    await editor.fill('');
    await page.getByText('Native UI verification',{exact:true}).first().click();
    await page.waitForTimeout(3500);
    observations.push({step:'conversation',text:await page.locator('body').innerText()});
    await page.screenshot({path:output('native-conversation.png')});
    await page.setViewportSize({width:402,height:874}); await page.waitForTimeout(1200);
    observations.push({step:'mobile-layout',...await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,text:document.body.innerText,editors:[...document.querySelectorAll('[contenteditable="true"]')].map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};})}))});
    await page.screenshot({path:output('native-mobile.png')});
  } catch(error) { observations.push({step:'interaction-error',error:String(error)}); }
  const interactionCalls=await page.evaluate(()=>Reflect.get(window,'__probeCalls'));
  await writeFile(output('native-interactions.json'),JSON.stringify({observations,errors,consoleEntries,blocked,calls:interactionCalls},null,2));
  const observation = (step: string) => observations.find(item => item.step === step);
  const checks = {
    originalHome: state.text.includes('What should we build?'),
    slashCandidates: String(observation('slash')?.text).includes('Plan mode'),
    skillPreview: String(observation('skills')?.text).includes('Check the original skill preview'),
    keyboardMention: String(observation('skill-keyboard-selection')?.html).includes('skill-mention-name="fixture-skill"'),
    conversation: String(observation('conversation')?.text).includes('const reused = true;'),
    narrowLayout: observation('mobile-layout')?.width === 402
      && observation('mobile-layout')?.scrollWidth === 402,
    noUncaughtErrors: errors.length === 0,
  };
  await writeFile(output('verification.json'), JSON.stringify({version,checks,outputDirectory},null,2));
  console.log(JSON.stringify({version,checks,outputDirectory}));
  if (Object.values(checks).includes(false)) process.exitCode = 1;
} finally {await browser!.close();await new Promise<void>(resolve=>server.close(()=>resolve()));}
