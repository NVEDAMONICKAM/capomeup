// Copies the pitch-shift engine into public/ so it's served byte-for-byte.
//
// Why not just bundle it: signalsmith-stretch builds its AudioWorklet by
// stringifying one of its own functions. CRA's Babel pass rewrites that
// function to call helpers that only exist in the main bundle, so the worklet
// crashes on load. Serving the original file avoids any transformation.
// Runs before `npm start` and `npm run build` (see package.json).
const fs = require('fs');
const path = require('path');

// (its package.json "exports" hides package.json from require.resolve)
const pkgDir = path.join(__dirname, '..', 'node_modules', 'signalsmith-stretch');
const { version } = require(path.join(pkgDir, 'package.json'));
const outDir = path.join(__dirname, '..', 'public', 'vendor');
const outFile = `signalsmith-stretch-${version}.js`;

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync(path.join(pkgDir, 'SignalsmithStretch.mjs'), path.join(outDir, outFile));
fs.writeFileSync(
  path.join(outDir, 'signalsmith-stretch-NOTICE.txt'),
  `signalsmith-stretch ${version} by Geraint Luff / Signalsmith Audio.\n` +
    'MIT licence (per its package.json). https://signalsmith-audio.co.uk/code/stretch/\n'
);
console.log(`copied signalsmith-stretch ${version} -> public/vendor/${outFile}`);
