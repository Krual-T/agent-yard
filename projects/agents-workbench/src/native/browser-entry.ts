import type { ReactNode } from 'react';
import type { Root } from 'react-dom/client';
import { openStatsigStorage } from './statsig-storage.ts';
import type { StatsigStorageProvider } from './statsig-storage.ts';
import { installStatsigStartup } from './statsig-startup.ts';
import type { StatsigStartupConstructor, StatsigStartupCore } from './statsig-startup.ts';

// This is the version boundary for the React modules that have not yet moved to
// TypeScript. Use their React runtime so the existing tree keeps one dispatcher.
interface RendererRuntime {
  fPt(): void; // Shared runtime initialization.
  uPt(): void; // Renderer environment initialization.
  gzt(): void; // React DOM module initialization.
  hMt(): { createRoot(container: Element): Root };
  vMt(): void; // State runtime initialization.
  yPt(): void; // Renderer services initialization.
  lPt<T>(load: () => Promise<T>, dependencies: string[], from: string): Promise<T>;
}
interface RendererApplication {
  jPr(): StatsigStartupCore & { Storage: { _setProvider(provider: StatsigStorageProvider): void } };
  rDr(): { StatsigClient: StatsigStartupConstructor };
  Ag(): void; // Registers routes, lifecycle, theme and startup measurements.
  jg(): Promise<ReactNode>; // Waits for host services and returns the React tree.
}

const assets = {
  client: '/assets/index.client-17f4cd7252fb.js',
  shared: '/assets/app-shared-61271c39e3c5.js',
  rpc: '/assets/rpc-e690e45d1264.js',
  application: '/assets/app-initial-a68277f60b93.js',
  applicationStyle: '/assets/app-initial-e7c27dd40beb.css',
};

performance.mark('workbench-entry');
const configurationStorage = openStatsigStorage();
const [client, runtime] = await Promise.all([
  import(assets.client) as Promise<{ n(): void; t(): void }>,
  import(assets.shared) as Promise<RendererRuntime>,
]);
client.n();
client.t();
runtime.fPt();
runtime.uPt();
await import(assets.rpc);
performance.mark('workbench-rpc-ready');
const application = await runtime.lPt(() => import(assets.application) as Promise<RendererApplication>,
  [assets.applicationStyle], import.meta.url);
application.jPr().Storage._setProvider(await configurationStorage);
installStatsigStartup(application.rDr().StatsigClient, application.jPr());
runtime.gzt();
const react = runtime.hMt();
application.Ag();
runtime.yPt();
runtime.vMt();
const container = document.getElementById('root');
if (!container) throw new Error('Root container not found');
const rendererWindow = window as Window & { __codexRoot?: Root };
const root = rendererWindow.__codexRoot ??= react.createRoot(container);
root.render(await application.jg());
performance.mark('workbench-render-requested');
