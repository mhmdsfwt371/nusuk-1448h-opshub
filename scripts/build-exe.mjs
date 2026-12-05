import { packager } from '@electron/packager';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

console.log('Packaging NusukOpsHub-1448H Windows Desktop (.exe)...');

const appPaths = await packager({
  dir: rootDir,
  name: 'NusukOpsHub-1448H',
  platform: 'win32',
  arch: 'x64',
  out: path.join(rootDir, 'release-desktop'),
  overwrite: true,
  asar: true,
  ignore: [
    /^\/src($|\/)/,
    /^\/release-desktop($|\/)/,
    /^\/\.git($|\/)/,
    /^\/\.github($|\/)/,
    /^\/data\/.*\.json$/,
    /^\/scripts($|\/)/,
    /^\/tsconfig.*\.json$/,
    /^\/vite\.config\.ts$/,
  ],
});

console.log('Windows Desktop .exe built successfully at:', appPaths.join(', '));
