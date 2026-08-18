/** Host marker for the provider-headers Client plugin. */

import type { Context } from '@deepseek-ai/cordis'

/** Stable Cordis plugin name. */
export const name = 'lifekernel-provider-headers'

/**
 * The feature is browser-owned; the Host half exists so Loader discovery can
 * attach the package's declared Client module.
 * @param _ctx - owning plugin context.
 */
export function apply(_ctx: Context): void {}
