import type { ReactNode } from 'react';
import type { Root } from 'react-dom/client';
import { openStatsigStorage } from './statsig-storage.ts';
import type { StatsigStorageProvider } from './statsig-storage.ts';
import { installStatsigStartup } from './statsig-startup.ts';
import type { StatsigStartupConstructor, StatsigStartupCore, StatsigConfigurationSnapshot } from './statsig-startup.ts';
import { rendererAssets as assets } from './renderer-assets.ts';
import { mountBrowserPet } from './browser-pet.ts';
import type { PetRenderer } from './browser-pet.ts';
import type { HostMessage } from './protocol.ts';
import { installSideChat } from './side-chat.ts';
import type { SideChatRuntime, SideChatRenderer } from './side-chat.ts';
import { installChromeWebviews } from '../browser-reuse/webview.tsx';
import type { BrowserRenderer } from '../browser-reuse/webview.tsx';

// This is the version boundary for the React modules that have not yet moved to
// TypeScript. Use their React runtime so the existing tree keeps one dispatcher.
interface RendererRuntime {
  fPt(): void; // Shared runtime initialization.
  uPt(): void; // Renderer environment initialization.
  gzt(): typeof import('react'); // The original React dispatcher.
  hMt(): { createRoot(container: Element): Root };
  vMt(): void; // State runtime initialization.
  yPt(): void; // Renderer services initialization.
  lPt<T>(load: () => Promise<T>, dependencies: string[], from: string): Promise<T>;
}
interface RendererApplication extends PetRenderer {
  jPr(): StatsigStartupCore & { Storage: { _setProvider(provider: StatsigStorageProvider): void } };
  rDr(): { StatsigClient: StatsigStartupConstructor };
  Ag(): void; // Registers routes, lifecycle, theme and startup measurements.
  jg(): Promise<ReactNode>; // Waits for host services and returns the React tree.
}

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
installStatsigStartup(application.rDr().StatsigClient, application.jPr(), async () => {
  const response = await fetch('/api/configuration/bootstrap');
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Local configuration snapshot returned HTTP ${response.status}`);
  return await response.json() as StatsigConfigurationSnapshot;
});
runtime.gzt();
const react = runtime.hMt();
application.Ag();
installChromeWebviews(runtime.gzt(), react, application as RendererApplication & BrowserRenderer);
installSideChat(runtime as RendererRuntime & SideChatRuntime, application as RendererApplication & SideChatRenderer);
runtime.yPt();
runtime.vMt();
const container = document.getElementById('root');
if (!container) throw new Error('Root container not found');
const rendererWindow = window as Window & { __codexRoot?: Root; electronBridge?: { sendMessageFromView(message: HostMessage): Promise<void> } };
const root = rendererWindow.__codexRoot ??= react.createRoot(container);
root.render(await application.jg());
const bridge = rendererWindow.electronBridge;
if (!bridge) throw new Error('Browser host bridge not found');
mountBrowserPet(runtime.gzt(), react, application, message => bridge.sendMessageFromView(message));
performance.mark('workbench-render-requested');
