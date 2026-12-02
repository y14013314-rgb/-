import {build} from 'esbuild';
import {readFile, rm, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const output = new URL('../../public/effects/', import.meta.url);
await rm(new URL('chunks/', output), {recursive: true, force: true});
await build({
  absWorkingDir: fileURLToPath(new URL('.', import.meta.url)),
  entryPoints: ['cards.js', 'gallery.js', 'river.js', 'itinerary.js', 'inquiry.js'],
  outdir: fileURLToPath(output),
  bundle: true,
  splitting: true,
  format: 'esm',
  target: 'es2020',
  minify: true,
  legalComments: 'inline',
  chunkNames: 'chunks/[name]-[hash]'
});

const notices = [];
for (const [name, file] of [
  ['motion', 'LICENSE.md'], ['framer-motion', 'LICENSE.md'], ['motion-dom', 'LICENSE.md'],
  ['motion-utils', 'LICENSE.md'], ['tslib', 'LICENSE.txt'], ['photoswipe', 'LICENSE']
]) {
  const license = await readFile(new URL(`node_modules/${name}/${file}`, import.meta.url), 'utf8');
  notices.push(`${name}\n${license}`);
}
const gsap = JSON.parse(await readFile(new URL('node_modules/gsap/package.json', import.meta.url), 'utf8'));
notices.push(`GSAP ${gsap.version}\n${gsap.license}`);
await writeFile(new URL('licenses.txt', output), notices.join('\n\n'));
