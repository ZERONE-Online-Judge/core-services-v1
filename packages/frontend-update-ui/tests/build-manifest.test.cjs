const test = require('node:test');
const assert = require('node:assert/strict');
test('the shared build plugin publishes exactly the emitted entry and HTML version', async () => {
  const { frontendVersionPlugin } = await import('../tools/vite-version.mjs');
  const plugin = frontendVersionPlugin('release-123', 'a'.repeat(40));
  assert.equal(plugin.transformIndexHtml()[0].attrs.content, 'release-123');
  const emitted = [];
  const context = { emitFile: (asset) => emitted.push(asset) };
  plugin.generateBundle.handler.call(
    context,
    {},
    {
      'index.html': { type: 'asset' },
      'assets/index-123.js': {
        type: 'chunk',
        isEntry: true,
        fileName: 'assets/index-123.js',
      },
    },
  );
  assert.equal(emitted[0].fileName, 'version.json');
  const manifest = JSON.parse(emitted[0].source);
  assert.equal(manifest.version, 'release-123');
  assert.equal(manifest.revision, 'a'.repeat(40));
  assert.equal(manifest.entry, '/assets/index-123.js');
  assert.ok(Number.isFinite(Date.parse(manifest.builtAt)));
  assert.throws(
    () => plugin.generateBundle.handler.call(context, {}, {}),
    /one HTML application entry/,
  );
});
