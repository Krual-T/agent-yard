// Patch a sanitized message fragment without replacing its existing blocks.
// Stable nodes keep browser selection, focused actions and inner scroll positions.
export function reconcileMarkdown(parent, fragment) {
  const incoming = [...fragment.childNodes];
  for (const [index, next] of incoming.entries()) {
    const current = parent.childNodes[index];
    if (!current) { parent.append(next); continue; }
    if (current === next || current.isEqualNode(next)) continue;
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
      reconcileMarkdown(current, next);
    } else current.replaceWith(next);
  }
  while (parent.childNodes.length > incoming.length) parent.childNodes[incoming.length].remove();
}
