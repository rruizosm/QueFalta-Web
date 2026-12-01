/** Mantiene el orden del catálogo y coloca cada sección bajo su padre. */
export function categoryNavTree(categories) {
  const nodes = new Map(categories.map((category) => [category.id, { ...category, children: [] }]));
  const roots = [];
  for (const category of categories) {
    const node = nodes.get(category.id);
    const parent = nodes.get(category.parentId);
    if (parent && parent !== node) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}
