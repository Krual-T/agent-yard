const CHANNEL = 'agents:notifications';
const requestLock = id => `${CHANNEL}:request:${id}`;
const visibleLock = id => `${CHANNEL}:visible:${id}`;
const completionLock = (threadId, turnId) => `${CHANNEL}:completion:${JSON.stringify([threadId, turnId])}`;
const ATTENTION = `${CHANNEL}:attention:`;
const FOCUSED = `${ATTENTION}focused:`;

function pendingSnapshot(value) {
  if (!Number.isSafeInteger(value?.revision) || value.revision < 0 || !Array.isArray(value.requests)) return null;
  const requests = new Map();
  for (const request of value.requests) {
    if (typeof request?.id !== 'string' || !request.id || typeof request.threadId !== 'string' || !request.threadId ||
      !['approval', 'question'].includes(request.kind)) continue;
    requests.set(request.id, { id: request.id, threadId: request.threadId, kind: request.kind });
  }
  return { revision: value.revision, requests };
}

export function createNotifications({ context, onChange, openThread }) {
  const NativeNotification = globalThis.Notification;
  const locks = globalThis.navigator?.locks;
  const Channel = globalThis.BroadcastChannel;
  let streamGeneration = 0, streamIsOpen = false, pageActive = true;
  let statusKnown = false, capability = null, completionCapability = null, connected = false, latestRevision = -1;
  let pending = new Map(), lastSseIds = null, lastSseRevision = -1;
  let channel = null, visibleLease = null, announcedVisible = null;
  let attentionLease = null, attentionSequence = 0;
  let previousActiveThreadId = null, previousWindowFocused = false;
  // Lease identities distinguish a new navigation/refocus from an older, delayed broadcast.
  const attentionOwner = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  let browserFailure = '', permissionError = '', requesting = false, permissionRequest;
  let observedPermission = NativeNotification?.permission || 'default';
  const claims = new Map();
  // Keep only the current observed turn per conversation; reconnects clear it entirely.
  const completions = new Map();

  function browserReason() {
    if (browserFailure) return browserFailure;
    if (globalThis.isSecureContext === false || typeof NativeNotification !== 'function' ||
      typeof NativeNotification.requestPermission !== 'function' || typeof locks?.request !== 'function' ||
      typeof locks.query !== 'function' || typeof Channel !== 'function') {
      return '当前浏览器暂无法发送系统通知，侧栏仍会显示待处理请求。';
    }
    return '';
  }

  function permissionState() {
    const unsupported = browserReason();
    const permission = NativeNotification?.permission || 'default';
    const available = !statusKnown ? null : capability === true && connected && streamIsOpen && pageActive;
    const completionAvailable = !statusKnown ? null : completionCapability === true && connected && streamIsOpen && pageActive;
    let reason = unsupported;
    if (!reason) {
      if (!statusKnown) reason = '正在读取通知状态。';
      else if (capability !== true && completionCapability !== true) reason = '当前连接暂不支持系统通知。';
      else if (!connected) reason = '连接 Codex 后可接收系统通知。';
      else if (!streamIsOpen || !pageActive) reason = '正在恢复通知连接。';
      else if (requesting) reason = '请在浏览器提示中选择是否允许通知。';
      else if (permissionError) reason = permissionError;
      else if (permission === 'denied') reason = '浏览器已阻止通知，可在网站设置中允许。';
      else if (permission !== 'granted') reason = '允许浏览器通知后，可在后台收到任务进展提醒。';
      else reason = '浏览器已允许通知。';
    }
    return { supported: !unsupported, available, completionAvailable, permission, requesting, reason };
  }

  function closeNotification(claim) {
    const notification = claim.notification;
    claim.notification = null;
    if (notification) {
      try { notification.close(); } catch {}
    }
  }

  function closeForThread(threadId) {
    for (const claim of claims.values()) {
      if (claim.threadId !== threadId) continue;
      claim.seen = true;
      closeNotification(claim);
    }
  }

  function releaseVisible() {
    const previous = visibleLease;
    visibleLease = null;
    announcedVisible = null;
    previous?.release();
  }

  function clearClaims() {
    const previous = [...claims.values()];
    claims.clear();
    for (const claim of previous) { closeNotification(claim); claim.release(); }
    clearCompletions();
  }

  function clearCompletions() {
    for (const entry of completions.values()) {
      if (entry.claim) { closeNotification(entry.claim); entry.claim.release(); }
    }
    completions.clear();
  }

  function releaseAttention() {
    const previous = attentionLease;
    attentionLease = null;
    previous?.release();
  }

  function failBrowser(reason = '当前浏览器无法显示系统通知，侧栏仍会显示待处理请求。') {
    if (browserFailure) return;
    browserFailure = reason;
    clearClaims();
    releaseVisible();
    releaseAttention();
    channel?.close();
    channel = null;
    onChange();
  }

  function openChannel() {
    if (channel || !pageActive || browserReason()) return;
    try {
      channel = new Channel(CHANNEL);
      channel.onmessage = async event => {
        if (!pageActive || !streamIsOpen) return;
        const data = event.data, generation = streamGeneration;
        if (data?.type === 'attention') {
          if (!completions.size || typeof data.name !== 'string' || typeof data.focused !== 'boolean' ||
            typeof data.navigation !== 'boolean' || data.threadId !== null && typeof data.threadId !== 'string' ||
            !data.name.startsWith(data.focused ? FOCUSED : `${ATTENTION}background:`)) return;
          try {
            const snapshot = await locks.query();
            if (pageActive && streamIsOpen && generation === streamGeneration &&
              snapshot.held.some(lock => lock.name === data.name)) applyAttention(data);
          } catch { if (pageActive && streamIsOpen && generation === streamGeneration) failBrowser(); }
          return;
        }
        if (data?.type !== 'visible' || typeof data.threadId !== 'string') return;
        const threadId = data.threadId;
        try {
          const snapshot = await locks.query();
          if (pageActive && streamIsOpen && generation === streamGeneration &&
            snapshot.held.some(lock => lock.name === visibleLock(threadId))) closeForThread(threadId);
        } catch { if (pageActive && streamIsOpen && generation === streamGeneration) failBrowser(); }
      };
    } catch { failBrowser(); }
  }

  function validClaim(claim) {
    if (claim.kind === 'completion') {
      const entry = completions.get(claim.threadId);
      return pageActive && streamIsOpen && completionCapability === true && connected &&
        claim.generation === streamGeneration && entry?.claim === claim && !entry.invalidated;
    }
    const current = pending.get(claim.id);
    return pageActive && streamIsOpen && capability === true && connected && claim.generation === streamGeneration &&
      claims.get(claim.id) === claim && current?.threadId === claim.threadId && current.kind === claim.kind;
  }

  function mayShow(claim) {
    const current = context();
    if (claim.kind === 'completion') {
      const mode = completionMode(current);
      return validClaim(claim) && !claim.seen && !browserReason() && NativeNotification.permission === 'granted' &&
        mode !== 'off' && (mode === 'always' || current.windowFocused !== true) &&
        ![...pending.values()].some(request => request.threadId === claim.threadId);
    }
    return validClaim(claim) && !claim.seen && !browserReason() && NativeNotification.permission === 'granted' &&
      current.preferences?.[claim.kind] !== false && current.visibleThreadId !== claim.threadId;
  }

  function showNotification(claim) {
    const name = context().threadName(claim.threadId);
    const named = typeof name === 'string' && name.trim();
    const completion = claim.kind === 'completion';
    const notification = new NativeNotification(completion ? named ? name : '本轮已结束'
      : claim.kind === 'approval' ? '需要审批' : '需要你回答', {
      body: completion ? 'Codex 已结束本轮回复。' : named ? name : '未命名对话',
      tag: completion ? `agents-turn-${JSON.stringify([claim.threadId, claim.turnId])}` : `agents-request-${claim.id}`,
    });
    claim.notification = notification;
    claim.seen = true;
    notification.onclose = () => { if (claim.notification === notification) claim.notification = null; };
    notification.onerror = () => { if (validClaim(claim)) failBrowser(); };
    notification.onclick = async event => {
      event?.preventDefault?.();
      closeNotification(claim);
      if (!validClaim(claim)) return;
      try { globalThis.window.focus(); await openThread(claim.threadId); } catch {}
    };
  }

  function consider(request) {
    if (browserReason() || claims.has(request.id) || !streamIsOpen || !pageActive) return;
    let release;
    const held = new Promise(resolve => { release = resolve; });
    const claim = { ...request, generation: streamGeneration, release, notification: null, seen: false };
    claims.set(request.id, claim);
    // Keep the claim after dismissal or suppression: an unresolved request is considered only once.
    try {
      locks.request(requestLock(request.id), { ifAvailable: true }, async lock => {
        if (!lock || !validClaim(claim)) return;
        const snapshot = await locks.query();
        if (!validClaim(claim)) return;
        const visible = snapshot.held.some(lock => lock.name === visibleLock(claim.threadId));
        if (mayShow(claim) && !visible) showNotification(claim);
        await held;
      }).catch(() => { if (validClaim(claim)) failBrowser(); }).finally(() => {
        if (claims.get(claim.id) === claim) claims.delete(claim.id);
        closeNotification(claim);
      });
    } catch { failBrowser(); }
  }

  function completionMode(current = context()) {
    const mode = current.preferences?.completion;
    return ['off', 'unfocused', 'always'].includes(mode) ? mode : 'unfocused';
  }

  function applyAttention(attention, local = false) {
    for (const entry of completions.values()) {
      const claim = entry.claim;
      if (!claim || !local && !claim.attentionSnapshot || claim.attentionSnapshot?.has(attention.name)) continue;
      if (claim.threadId === attention.threadId && (attention.navigation || attention.focused)) {
        entry.invalidated = true;
        claim.seen = true;
        closeNotification(claim);
      } else if (attention.focused && !claim.seen && completionMode() !== 'always') claim.seen = true;
    }
  }

  function syncAttention(current) {
    const threadId = typeof current.activeThreadId === 'string' ? current.activeThreadId : null;
    const focused = current.windowFocused === true;
    const navigation = threadId !== previousActiveThreadId;
    const refocused = focused && !previousWindowFocused;
    previousActiveThreadId = threadId;
    previousWindowFocused = focused;
    if (attentionLease?.threadId === threadId && attentionLease.focused === focused) return;
    releaseAttention();
    if (!pageActive || browserReason() || !focused && !threadId) return;
    let release;
    const held = new Promise(resolve => { release = resolve; });
    const attention = { type: 'attention', name: `${focused ? FOCUSED : `${ATTENTION}background:`}${attentionOwner}:${++attentionSequence}`,
      threadId, focused, navigation, release };
    attentionLease = attention;
    if (navigation || refocused) applyAttention(attention, true);
    try {
      locks.request(attention.name, { mode: 'shared' }, async () => {
        if (attentionLease !== attention || !pageActive || browserReason()) return;
        if (navigation || focused) {
          const { release: unused, ...message } = attention;
          channel?.postMessage(message);
        }
        await held;
      }).catch(() => { if (attentionLease === attention && pageActive) failBrowser(); });
    } catch { failBrowser(); }
  }

  function revokeCompletion(threadId) {
    const entry = completions.get(threadId);
    if (!entry) return;
    entry.invalidated = true;
    if (entry.claim) { entry.claim.seen = true; closeNotification(entry.claim); }
  }

  function considerCompletion(params) {
    const { threadId, turnId, status } = params || {};
    if (typeof threadId !== 'string' || !threadId || typeof turnId !== 'string' || !turnId ||
      !['completed', 'failed', 'interrupted'].includes(status)) return;
    const previous = completions.get(threadId);
    if (previous?.turnId === turnId && previous.state === 'terminal' ||
      previous?.state === 'running' && previous.turnId !== turnId) return;
    if (previous?.claim) { closeNotification(previous.claim); previous.claim.release(); }
    const entry = { turnId, state: 'terminal', invalidated: false, claim: null };
    completions.set(threadId, entry);
    if (browserReason()) return;
    let release;
    const held = new Promise(resolve => { release = resolve; });
    const claim = { kind: 'completion', threadId, turnId, generation: streamGeneration, release,
      notification: null, seen: false, attentionSnapshot: null };
    entry.claim = claim;
    try {
      locks.request(completionLock(threadId, turnId), { ifAvailable: true }, async lock => {
        if (!lock || !validClaim(claim)) return;
        const snapshot = await locks.query();
        if (!validClaim(claim)) return;
        claim.attentionSnapshot = new Set(snapshot.held.filter(lock => lock.name.startsWith(ATTENTION)).map(lock => lock.name));
        const focused = snapshot.held.some(lock => lock.name.startsWith(FOCUSED));
        if (mayShow(claim) && (completionMode() === 'always' || !focused)) showNotification(claim);
        claim.seen = true;
        await held;
      }).catch(() => { if (validClaim(claim)) failBrowser(); }).finally(() => closeNotification(claim));
    } catch { failBrowser(); }
  }

  function handleEvent(message) {
    if (!pageActive || !streamIsOpen || !connected) return;
    const { method, params } = message || {};
    const threadId = method === 'workbench/request' ? params?.params?.threadId : params?.threadId;
    if (method === 'workbench/turn-completed') {
      if (completionCapability !== true) return;
      contextChanged();
      considerCompletion(params);
    } else if (method === 'turn/started' && typeof threadId === 'string' && typeof params.turn?.id === 'string') {
      const previous = completions.get(threadId);
      if (previous?.turnId === params.turn.id && previous.state === 'terminal') return;
      if (previous?.claim) { closeNotification(previous.claim); previous.claim.release(); }
      completions.set(threadId, { turnId: params.turn.id, state: 'running', invalidated: false, claim: null });
    } else if (typeof threadId === 'string' && (['workbench/request', 'thread/queue/changed', 'thread/goal/updated',
      'thread/goal/cleared', 'thread/archived', 'thread/closed'].includes(method) ||
      method === 'thread/status/changed' && params.status?.type === 'active')) {
      revokeCompletion(threadId);
    }
  }

  function contextChanged() {
    openChannel();
    const current = context();
    syncAttention(current);
    const next = pageActive && streamIsOpen && !browserReason() && typeof current.visibleThreadId === 'string'
      ? current.visibleThreadId : null;
    if ((visibleLease?.threadId || null) !== next) {
      releaseVisible();
      if (next) {
        let release;
        const held = new Promise(resolve => { release = resolve; });
        const lease = { threadId: next, generation: streamGeneration, release };
        visibleLease = lease;
        try {
          locks.request(visibleLock(next), { mode: 'shared' }, async () => {
            if (visibleLease === lease && pageActive && streamIsOpen && lease.generation === streamGeneration) await held;
          }).catch(() => failBrowser());
        } catch { failBrowser(); }
      }
    }
    if (next) {
      closeForThread(next);
      if (announcedVisible !== next) {
        announcedVisible = next;
        try { channel?.postMessage({ type: 'visible', threadId: next }); } catch { failBrowser(); }
      }
    }
    const permission = NativeNotification?.permission || 'default';
    for (const claim of claims.values()) {
      if (permission !== 'granted' || current.preferences?.[claim.kind] === false) {
        claim.seen = true;
        closeNotification(claim);
      }
    }
    for (const entry of completions.values()) {
      const claim = entry.claim;
      if (claim && (permission !== 'granted' || completionMode(current) === 'off' ||
        !claim.seen && completionMode(current) !== 'always' && current.windowFocused === true)) {
        claim.seen = true;
        closeNotification(claim);
      }
    }
    if (permission !== observedPermission) {
      observedPermission = permission;
      permissionError = '';
      onChange();
    }
  }

  function resetSse() { lastSseIds = null; lastSseRevision = -1; }

  function streamOpen() {
    streamGeneration++;
    streamIsOpen = pageActive;
    statusKnown = false; capability = null; completionCapability = null; latestRevision = -1;
    resetSse(); clearClaims(); releaseVisible();
    contextChanged();
    onChange();
  }

  function streamClosed() {
    streamGeneration++;
    streamIsOpen = false;
    resetSse(); clearClaims(); releaseVisible();
    onChange();
  }

  function observeConnection(value) {
    const next = value === true;
    if (statusKnown && next !== connected) {
      streamGeneration++;
      clearClaims();
      releaseVisible();
    }
    connected = next;
  }

  function updateStatus(status, { source, generation } = {}) {
    if (!pageActive || !['http', 'sse'].includes(source) || source === 'http' && generation !== streamGeneration ||
      generation != null && generation !== streamGeneration || source === 'sse' && !streamIsOpen) return;
    const snapshot = pendingSnapshot(status?.pendingRequests);
    if (!snapshot) {
      if (latestRevision < 0) {
        observeConnection(status?.connected);
        statusKnown = true; capability = false; completionCapability = status?.completionNotificationsSupported === true;
        pending.clear(); clearClaims(); resetSse();
        contextChanged();
        onChange();
      }
      return;
    }
    if (snapshot.revision >= latestRevision) {
      observeConnection(status.connected);
      latestRevision = snapshot.revision; statusKnown = true; capability = true;
      completionCapability = status.completionNotificationsSupported === true;
      if (!completionCapability) clearCompletions();
      pending = connected ? snapshot.requests : new Map();
      for (const request of pending.values()) revokeCompletion(request.threadId);
      for (const [id, claim] of claims) {
        const request = pending.get(id);
        if (request?.threadId === claim.threadId && request.kind === claim.kind) continue;
        claims.delete(id); closeNotification(claim); claim.release();
      }
      if (!connected) { clearClaims(); releaseVisible(); resetSse(); }
    }
    // HTTP can be newer than the next SSE frame; keep a separate SSE baseline for additions.
    if (source === 'sse' && snapshot.revision > lastSseRevision) {
      if (status.connected !== true) resetSse();
      else {
        const previous = lastSseIds;
        lastSseIds = new Set(snapshot.requests.keys());
        lastSseRevision = snapshot.revision;
        if (previous) {
          for (const request of snapshot.requests.values()) {
            const latest = pending.get(request.id);
            if (!previous.has(request.id) && latest?.threadId === request.threadId && latest.kind === request.kind) consider(request);
          }
        }
      }
    }
    contextChanged();
    onChange();
  }

  function requestPermission() {
    if (permissionRequest) return permissionRequest;
    const state = permissionState();
    if (!state.supported || state.available !== true && state.completionAvailable !== true || state.permission !== 'default') return Promise.resolve(state);
    requesting = true; permissionError = '';
    onChange();
    let result;
    // Call synchronously so the settings button's user activation reaches the browser.
    try { result = NativeNotification.requestPermission(); }
    catch { result = Promise.reject(new Error('permission request failed')); }
    permissionRequest = Promise.resolve(result).catch(() => {
      permissionError = '浏览器未能完成授权，请重试或检查网站设置。';
    }).then(() => {
      requesting = false; permissionRequest = null;
      observedPermission = NativeNotification.permission;
      contextChanged();
      onChange();
      return permissionState();
    });
    return permissionRequest;
  }

  globalThis.window.addEventListener('pagehide', () => {
    pageActive = false;
    streamClosed();
    releaseAttention();
    channel?.close(); channel = null;
  });
  globalThis.window.addEventListener('pageshow', () => { pageActive = true; contextChanged(); onChange(); });
  openChannel();

  return {
    streamOpen, streamClosed, generation: () => streamGeneration, updateStatus, contextChanged, handleEvent,
    pendingFor: threadId => [...pending.values()].filter(request => threadId == null || request.threadId === threadId).map(request => ({ ...request })),
    permissionState, requestPermission,
  };
}
