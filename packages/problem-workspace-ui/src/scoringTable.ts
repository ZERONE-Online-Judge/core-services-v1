// Only inspect the normalized table markup after the statement sanitizer.
type Node = {
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
};

function hasClass(node: Node, name: string) {
  const classes = node.properties?.className;
  return Array.isArray(classes) && classes.includes(name);
}

const generic = /^(?:제약 조건|제한 조건|추가 제약 조건|추가 조건|제한)$/;

export function formatScoringTables() {
  return (tree: Node) => {
    function visit(node: Node, inTable: boolean) {
      if (!node.children) return;
      if (node.tagName === 'div' && hasClass(node, 'scoring-table-wrap')) {
        Object.assign(node.properties!, { role: 'region', tabIndex: 0, ariaLabel: '채점표' });
      }
      if (node.tagName === 'table') inTable = hasClass(node, 'scoring-table');
      if (inTable && node.tagName === 'td') {
        const parts = node.children.filter((child) => child.tagName || child.value?.trim());
        const section = parts[0];
        // A single generic label repeats the column heading. Preserve named
        // constraints, empty labels with no body, and multi-part conditions.
        if (parts.length === 1 && hasClass(section, 'scoring-condition') && section.children) {
          const [label, ...body] = section.children;
          if (label?.tagName === 'strong' && label.children?.length === 1 &&
              generic.test(label.children[0].value?.trim() ?? '') &&
              body.some((child) => child.tagName || child.value?.trim())) {
            section.children = body;
          }
        }
      }
      for (const child of node.children) visit(child, inTable);
    }
    visit(tree, false);
  };
}
