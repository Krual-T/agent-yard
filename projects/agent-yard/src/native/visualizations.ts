// Static resources generated from Yard's own source build.
export const sourceRendererPrefix = '/source-renderer-v1';
const resourceOrigins = ['https://persistent.oaistatic.com/plugins/visualize/charts/', 'https://cdnjs.cloudflare.com',
  'https://cdn.jsdelivr.net', 'https://esm.sh', 'https://fonts.bunny.net', 'https://fonts.googleapis.com',
  'https://fonts.gstatic.com', 'https://unpkg.com'].join(' ');

// Execute the official HTML kit and fragment in one opaque-origin frame. Its
// MessagePorts expose only the renderer's visualization handlers. The policy is
// an HTTP header, so authored markup cannot remove it via document.write.
export const visualizationSandboxPolicy = [
  "sandbox allow-scripts",
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval' blob: " + resourceOrigins,
  "style-src 'unsafe-inline' " + resourceOrigins,
  'img-src data: blob: ' + resourceOrigins,
  'font-src data: ' + resourceOrigins,
  'connect-src data: blob:',
  "frame-src 'none'",
  'worker-src blob:',
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join('; ');
