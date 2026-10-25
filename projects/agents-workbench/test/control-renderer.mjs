// Controller tests consume the renderer's public props without a browser.
// React's real mount, event handling and layout are verified in the UI fixture.
export function controlRenderer($) {
  return snapshot => {
    for (const [id, props] of Object.entries(snapshot)) {
      const element = $(id);
      for (const [key, value] of Object.entries(props)) {
        if (key === 'text') element.textContent = value;
        else if (key.startsWith('aria-')) element.setAttribute(key, String(value));
        else element[key] = value;
      }
    }
  };
}
