let nextId = 0;

export function componentId(prefix: string) {
  return `fi-${prefix}-${++nextId}`;
}

export function element<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className = '', content?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}
