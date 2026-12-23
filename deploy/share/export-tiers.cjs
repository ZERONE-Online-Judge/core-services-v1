// Export the same components used by the Problems list, including the rank paths,
// gradients, CSS variables, and the provisional clock. Run in a separate process.
const fs = require('node:fs');
const path = require('node:path');
const web = path.resolve(process.argv[2]);
const load = require('node:module').createRequire(path.join(web, 'package.json'));
const ts = load('typescript');
const React = load('react');
const {renderToStaticMarkup} = load('react-dom/server');
const dir = path.join(web, 'src/components/problem');
require.extensions['.tsx'] = (mod, file) => {
  const {outputText} = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS
    }
  });
  mod._compile(outputText, file);
};
require.extensions['.css'] = () => {};
const {ProblemTier, ProblemTierLabel} = load(path.join(dir, 'ProblemTier.tsx'));
const labels = [];
const nodes = [];
for (const difficulty_provisional of [false, true]) {
  for (const tier of [null, '브론즈', '실버', '골드', '플래티넘', '다이아', '루비', '마스터']) {
    for (const rank of tier ? ['', ' I', ' II', ' III', ' IV', ' V'] : ['']) {
      const problem = {difficulty: tier ? tier + rank : null, difficulty_provisional};
      labels.push(ProblemTierLabel({problem}));
      nodes.push(React.createElement('div', {key: labels.length},
        React.createElement(ProblemTier, {problem})));
    }
  }
}
const css = fs.readFileSync(path.join(dir, 'tier.css'), 'utf8');
const html = '<!doctype html><style>' + css + `
  body{margin:0;display:grid;grid-template-columns:repeat(10,160px)}
  div{height:160px;display:grid;place-items:center}
  .zoj-tier{width:100px}
</style>` + renderToStaticMarkup(React.createElement(React.Fragment, null, nodes));
process.stdout.write(JSON.stringify({html,labels}));
