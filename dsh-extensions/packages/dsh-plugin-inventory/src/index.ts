/** Host marker for the package-provenance inventory Client plugin. */

import type { Context } from '@deepseek-ai/cordis'

/** Stable Cordis plugin name. */
export const name = 'lifekernel-plugin-inventory'

/**
 * Inventory data remains owned by the official Host plugin. This Host marker
 * only lets Loader discovery attach the package's declared Client module.
 */
export function apply(_ctx: Context): void {}
