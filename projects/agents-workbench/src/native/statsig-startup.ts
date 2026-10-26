export interface StatsigStartupUser {
  [key: string]: unknown;
}

export interface StatsigStartupResult {
  success: boolean;
  source: string;
  error?: unknown;
  warnings?: string[];
}

export interface StatsigStartupClient {
  loadingStatus: string;
  dataAdapter: {
    getDataSync(user: StatsigStartupUser): {
      data: string;
      fullUserHash?: string | null;
    } | null;
  };
  getContext(): {
    user: StatsigStartupUser;
    options: { disableStorage?: boolean };
  };
  initializeAsync(options?: unknown): Promise<StatsigStartupResult>;
  initializeSync(options: { disableBackgroundCacheRefresh: boolean }): StatsigStartupResult;
  refreshValuesAsync(): Promise<StatsigStartupResult>;
}

export interface StatsigStartupConstructor {
  prototype: StatsigStartupClient;
}

export interface StatsigStartupCore {
  Storage: { getProviderName(): string };
  _getFullUserHash(user: StatsigStartupUser): string | null;
  Log: { error(...values: unknown[]): void };
}

/** Adapt the fixed renderer's async hook to the SDK's supported cached startup. */
export function installStatsigStartup(Client: StatsigStartupConstructor, core: StatsigStartupCore): void {
  const initializeAsync = Client.prototype.initializeAsync;
  const initializations = new WeakMap<StatsigStartupClient, Promise<StatsigStartupResult>>();
  Client.prototype.initializeAsync = function (options) {
    if (this.loadingStatus !== 'Uninitialized') {
      return initializations.get(this) ?? initializeAsync.call(this, options);
    }
    performance.mark('workbench-config-initialize');

    const { user, options: clientOptions } = this.getContext();
    if (clientOptions.disableStorage || core.Storage.getProviderName() === 'InMemory') {
      return initializeAsync.call(this, options);
    }
    // The SDK checks stable ID and user cache key. Also require the complete
    // targeting user to match; the SDK's normal key omits fields such as plan.
    const cached = this.dataAdapter.getDataSync(user);
    if (!cached?.fullUserHash || cached.fullUserHash !== core._getFullUserHash(user)) {
      performance.mark('workbench-config-cache-miss');
      return initializeAsync.call(this, options);
    }
    try {
      if (JSON.parse(cached.data)?.has_updates !== true) return initializeAsync.call(this, options);
    } catch {
      return initializeAsync.call(this, options);
    }

    const initialized = this.initializeSync({ disableBackgroundCacheRefresh: true });
    if (!initialized.success || initialized.warnings?.includes('NoCachedValues')) {
      return initializeAsync.call(this, options);
    }
    const result = Promise.resolve(initialized);
    performance.mark('workbench-config-cache-ready');
    initializations.set(this, result);
    // refreshValuesAsync applies new evaluations and emits values_updated. The
    // default initializeSync background job only refreshes the adapter's cache.
    void this.refreshValuesAsync().then(update => {
      if (!update.success) core.Log.error('Statsig background configuration refresh failed', update.error);
    }, error => core.Log.error('Statsig background configuration refresh failed', error));
    return result;
  };
}
