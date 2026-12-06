/** Publish the manifest only after Vite has emitted the application entry. */
export function frontendVersionPlugin(version, revision) {
  const builtAt = new Date().toISOString();
  return {
    name: 'zoj-frontend-version',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { name: 'zoj-frontend-version', content: version },
          injectTo: 'head',
        },
      ];
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const entries = Object.values(bundle).filter(
          (output) => output.type === 'chunk' && output.isEntry,
        );
        if (entries.length !== 1 || !bundle['index.html'])
          throw new Error(
            'Frontend version requires one HTML application entry',
          );
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source:
            JSON.stringify({
              schemaVersion: 1,
              version,
              revision,
              builtAt,
              entry: '/' + entries[0].fileName,
            }) + '\n',
        });
      },
    },
  };
}
