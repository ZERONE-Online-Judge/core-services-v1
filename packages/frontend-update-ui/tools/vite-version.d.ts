export declare function frontendVersionPlugin(
  version: string,
  revision: string | null,
): {
  name: string;
  apply: 'build';
  transformIndexHtml(): {
    tag: string;
    attrs: Record<string, string>;
    injectTo: 'head';
  }[];
  generateBundle: {
    order: 'post';
    handler(
      this: {
        emitFile(asset: {
          type: 'asset';
          fileName: string;
          source: string;
        }): unknown;
      },
      options: unknown,
      bundle: Record<
        string,
        { type: string; isEntry?: boolean; fileName: string }
      >,
    ): void;
  };
};
