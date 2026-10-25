// Patch a sanitized message fragment without replacing its existing blocks.
// Stable nodes keep browser selection, focused actions and inner scroll positions.
export function reconcileMarkdown(parent, fragment, keyFor) {
  const incoming = [...fragment.childNodes];
  const retained = keyFor && new Map([...parent.childNodes].filter(child => keyFor(child) != null).map(child => [keyFor(child), child]));
  for (const [index, next] of incoming.entries()) {
    let current = parent.childNodes[index];
    const key = keyFor?.(next);
    if (key != null) {
      const matched = retained.get(key);
      if (matched && matched !== current) { parent.insertBefore(matched, current || null); current = matched; }
      else if (!matched && keyFor(current) !== key) { parent.insertBefore(next, current || null); continue; }
    } else if (current && keyFor?.(current) != null) {
      parent.insertBefore(next, current); continue;
    }
    if (!current) { parent.append(next); continue; }
    if (current === next || current.isEqualNode(next) && (!keyFor || current.nodeType === 3)) continue;
    if (current.nodeType !== next.nodeType || current.nodeName !== next.nodeName || current.namespaceURI !== next.namespaceURI) {
      current.replaceWith(next); continue;
    }
    if (current.nodeType === 3) {
      // A suffix edit keeps range offsets in the unchanged prefix intact.
      let prefix = 0;
      while (prefix < current.data.length && current.data[prefix] === next.data[prefix]) prefix++;
      current.replaceData(prefix, current.data.length - prefix, next.data.slice(prefix));
    } else if (current.nodeType === 1) {
      for (const name of current.getAttributeNames()) if (!next.hasAttribute(name)) current.removeAttribute(name);
      for (const name of next.getAttributeNames()) {
        const value = next.getAttribute(name);
        if (current.getAttribute(name) !== value) current.setAttribute(name, value);
      }
      reconcileMarkdown(current, next, keyFor);
    } else current.replaceWith(next);
  }
  while (parent.childNodes.length > incoming.length) parent.childNodes[incoming.length].remove();
}
