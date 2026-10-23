const CHANNEL = 'agents:notifications';
const requestLock = id => `${CHANNEL}:request:${id}`;
const visibleLock = id => `${CHANNEL}:visible:${id}`;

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
  let statusKnown = false, capability = null, connected = false, latestRevision = -1;
  let pending = new Map(), lastSseIds = null, lastSseRevision = -1;
  let channel = null, visibleLease = null, announcedVisible = null;
  let browserFailure = '', permissionError = '', requesting = false, permissionRequest;
  let observedPermission = NativeNotification?.permission || 'default';
  const claims = new Map();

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
    let reason = unsupported;
    if (!reason) {
      if (!statusKnown) reason = '正在读取通知状态。';
      else if (capability !== true) reason = '当前连接暂不支持待处理通知。';
      else if (!connected) reason = '连接 Codex 后可接收待处理通知。';
      else if (!streamIsOpen || !pageActive) reason = '正在恢复通知连接。';
      else if (requesting) reason = '请在浏览器提示中选择是否允许通知。';
      else if (permissionError) reason = permissionError;
      else if (permission === 'denied') reason = '浏览器已阻止通知，可在网站设置中允许。';
      else if (permission !== 'granted') reason = '允许浏览器通知后，可在后台收到审批和提问提醒。';
      else reason = '浏览器已允许通知。';
    }
    return { supported: !unsupported, available, permission, requesting, reason };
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
  }

  function failBrowser(reason = '当前浏览器无法显示系统通知，侧栏仍会显示待处理请求。') {
    if (browserFailure) return;
    browserFailure = reason;
    clearClaims();
    releaseVisible();
    channel?.close();
    channel = null;
    onChange();
  }

  function openChannel() {
    if (channel || !pageActive || browserReason()) return;
    try {
      channel = new Channel(CHANNEL);
      channel.onmessage = async event => {
        if (!pageActive || !streamIsOpen || event.data?.type !== 'visible' || typeof event.data.threadId !== 'string') return;
        const generation = streamGeneration, threadId = event.data.threadId;
        try {
          const snapshot = await locks.query();
          if (pageActive && streamIsOpen && generation === streamGeneration &&
            snapshot.held.some(lock => lock.name === visibleLock(threadId))) closeForThread(threadId);
        } catch { failBrowser(); }
      };
    } catch { failBrowser(); }
  }

  function validClaim(claim) {
    const current = pending.get(claim.id);
    return pageActive && streamIsOpen && capability === true && connected && claim.generation === streamGeneration &&
      claims.get(claim.id) === claim && current?.threadId === claim.threadId && current.kind === claim.kind;
  }

  function mayShow(claim) {
    const current = context();
    return validClaim(claim) && !claim.seen && !browserReason() && NativeNotification.permission === 'granted' &&
      current.preferences?.[claim.kind] !== false && current.visibleThreadId !== claim.threadId;
  }

  function showNotification(claim) {
    const name = context().threadName(claim.threadId);
    const notification = new NativeNotification(claim.kind === 'approval' ? '需要审批' : '需要你回答', {
      body: typeof name === 'string' && name.trim() ? name : '未命名对话',
      tag: `agents-request-${claim.id}`,
    });
    claim.notification = notification;
    claim.seen = true;
    notification.onclose = () => { if (claim.notification === notification) claim.notification = null; };
    notification.onerror = () => failBrowser();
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
      }).catch(() => failBrowser()).finally(() => {
        if (claims.get(claim.id) === claim) claims.delete(claim.id);
        closeNotification(claim);
      });
    } catch { failBrowser(); }
  }

  function contextChanged() {
    openChannel();
    const current = context();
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
    statusKnown = false; capability = null; latestRevision = -1;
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
        statusKnown = true; capability = false;
        pending.clear(); clearClaims(); resetSse();
        onChange();
      }
      return;
    }
    if (snapshot.revision >= latestRevision) {
      observeConnection(status.connected);
      latestRevision = snapshot.revision; statusKnown = true; capability = true;
      pending = connected ? snapshot.requests : new Map();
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
    if (!state.supported || state.available !== true || state.permission !== 'default') return Promise.resolve(state);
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
    channel?.close(); channel = null;
  });
  globalThis.window.addEventListener('pageshow', () => { pageActive = true; contextChanged(); onChange(); });
  openChannel();

  return {
    streamOpen, streamClosed, generation: () => streamGeneration, updateStatus, contextChanged,
    pendingFor: threadId => [...pending.values()].filter(request => threadId == null || request.threadId === threadId).map(request => ({ ...request })),
    permissionState, requestPermission,
  };
}
