type Node = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
};

function element(tagName: string, className: string, children: Node[]): Node {
  return { type: 'element', tagName, properties: { className: [className] }, children };
}

// Imported I/O layouts wrap each field (sometimes the whole line) in
// dollar signs. Reject the entire block if even one line contains code,
// literal data or an unmatched delimiter. Keep all formulas as text nodes.
function layout(pre: Node): Node | undefined {
  const code = pre.children?.[0];
  if (pre.children?.length !== 1 || code?.tagName !== 'code' ||
      code.properties?.className || code.children?.length !== 1) return;
  const text = code.children[0];
  if (text.type !== 'text' || !text.value?.includes('$')) return;

  const rows: Node[] = [];
  let formulas = 0;
  for (const line of text.value.trim().split(/\r?\n/)) {
    const cells: Node[] = [];
    const tokens = /\s+|\$([^$\r\n]+)\$|\.\.\.|:/y;
    while (tokens.lastIndex < line.length) {
      const match = tokens.exec(line);
      if (!match) return;
      if (match[1] != null) {
        if (!match[1].trim() || match[1].endsWith('\\') || ++formulas > 1024) return;
        cells.push(element('span', 'math-inline', [{ type: 'text', value: match[1] }]));
      } else if (match[0].trim()) {
        cells.push({ type: 'text', value: match[0] });
      } else if (cells.length) {
        cells.push({ type: 'text', value: match[0] });
      }
    }
    if (!cells.length) return;
    rows.push(element('div', 'zoj-io-line', cells));
  }
  if (formulas) return element('div', 'zoj-io-format', rows);
}

// Apply only to input/output descriptions, after sanitization and before KaTeX.
export function formatStatementIO() {
  return function visit(node: Node) {
    node.children?.forEach((child, index, children) => {
      if (child.tagName === 'pre') children[index] = layout(child) ?? child;
      else visit(child);
    });
  };
}
