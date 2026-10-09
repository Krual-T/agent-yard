// Rebuild the self-contained HTML from the authored template and existing local evidence images.
// Run from any directory: node research/cyanobacteria-scene-augmentation/build_exploration_story.mjs
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../..');
const assets={
  IMAGE_MECHANISM:'tmp/cyanobacteria-mechanism-20261004-nPHzy6/final-medium.jpg',
  IMAGE_OLD:'tmp/cyanobacteria-training-visuals-20261004-8xGAjX/overview-medium.jpg',
  IMAGE_PASTE:'tmp/cyanobacteria-copy-paste-20261002-BJzSen/sheets/representatives.jpg',
  CASE_RGB:'tmp/router-failures-20261007/visuals/case-02/rgb896.png',
  CASE_GT:'tmp/router-failures-20261007/visuals/case-02/gt.png',
  CASE_SELECTED:'tmp/router-failures-20261007/visuals/case-02/low_contrast_mask.png',
  CASE_BEST:'tmp/router-failures-20261007/visuals/case-02/glare_wave_mask.png',
};
let html=await readFile(path.join(here,'exploration-story.html.in'),'utf8');
for(const [key,file] of Object.entries(assets)){
  const data=await readFile(path.join(root,file));
  const mime=path.extname(file)==='.png'?'image/png':'image/jpeg';
  html=html.replaceAll('@@'+key+'@@','data:'+mime+';base64,'+data.toString('base64'));
}
if(/@@[A-Z_]+@@/.test(html))throw new Error('Unresolved image marker');
const outDir=path.join(root,'tmp/cyanobacteria-process-20261009');
await mkdir(outDir,{recursive:true});
const output=path.join(outDir,'cyanobacteria-exploration.html');
await writeFile(output,html);
console.log(output);
