/** Bundles the project once with the same webpack override as remotion.config.ts. */
import path from 'node:path';
import {bundle} from '@remotion/bundler';

export const webpackOverride = (config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    extensionAlias: {...(config.resolve?.extensionAlias ?? {}), '.js': ['.ts', '.tsx', '.js']},
  },
});

export const bundleProject = () => bundle({entryPoint: path.resolve('src/index.ts'), webpackOverride});
