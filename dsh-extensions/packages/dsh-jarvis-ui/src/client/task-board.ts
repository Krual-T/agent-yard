/** Return the scroll position that centers one task inside the Task Board viewport. */
export function centeredTaskScrollTop(
  viewportHeight: number,
  contentHeight: number,
  itemOffsetTop: number,
  itemHeight: number,
): number {
  const maxScrollTop = Math.max(0, contentHeight - viewportHeight)
  const centered = itemOffsetTop - (viewportHeight - itemHeight) / 2
  return Math.min(maxScrollTop, Math.max(0, centered))
}
