import fs from 'node:fs/promises';
for(const name of ['nxt-ramp.js','nxt-school-sample.js','nxt-usb.js','nxt-math.js','nxt-optimize.js','nxt-rxe.js','nxt-compiler.js','nxt-connection.js','nxt-blocks.js','nxt-extras.js','nxt-structure.js'])await fs.copyFile('dist/'+name,'out/'+name);

await import('./tools/build-startup.mjs');
