import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {ROSTER} from '../characters/roster.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const readme=await readFile(path.join(root,'README.md'),'utf8');

test('README showcase uses current official portraits, never old sprites or world backgrounds',()=>{
  // Policy update (2026-12-16): the shipped gallery portraits and photobooth
  // strips are current official art, so the showcase may embed them. Old
  // sprite sheets and static world backgrounds stay banned — living scenes
  // are drawn by Canvas, not reused raster backdrops.
  assert.doesNotMatch(readme, /assets\/(?:sprites|worlds)\/[^\s)"]+\.(?:png|jpe?g|webp|gif)/i);
  assert.doesNotMatch(readme, /!\[[^\]]*\]\((?!assets\/og\/ohana-og\.jpg\))[^)]*\.(?:png|jpe?g|webp|gif)(?:\)|\?)/i);
  assert.match(readme,/assets\/portraits\/kilo\.jpg/);
  assert.match(readme,/assets\/photobooth\/nacar\.webp/);
  assert.match(readme,/assets\/photobooth\/ia\.webp/);
  assert.match(readme,/gallery\.html/);
  assert.match(readme,/Canvas 2D/);
});

test('each canonical hero is represented in README and served by the live Canvas gallery',async()=>{
  assert.equal(ROSTER.length, 12);
  assert.match(readme,/gallery\.html/);
  const gallery=await readFile(path.join(root,'gallery.html'),'utf8');
  assert.match(gallery,/import\s*\{\s*ROSTER\s*\}\s*from\s*["']\.\/characters\/roster\.js["']/);
  for(const hero of ROSTER){
    const label=hero.id==='cat'?'Michi':hero.name;
    assert.ok(readme.includes(label),'Hero absent from README: '+label);
  }
});

test('README local source and docs links resolve to existing repository paths',async()=>{
  const refs=[...readme.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)]
    .map(match=>match[1])
    .filter(ref=>!(/^(?:https?:|mailto:|#)/.test(ref)));
  const img=[...readme.matchAll(/<img[^>]+src=["']([^"']+)["']/g)]
    .map(match=>match[1])
    .filter(ref=>!(/^https?:/.test(ref)));
  assert.ok(refs.includes('docs/KILO-V1.md'));
  assert.ok(refs.includes('docs/CHARACTER-PHASES.md'));
  assert.ok(refs.includes('LICENSE'));
  for(const ref of [...refs,...img]){
    const candidate=path.resolve(root,decodeURIComponent(ref.split('#')[0].split('?')[0]));
    assert.ok(candidate.startsWith(root+path.sep),'Path outside repository: '+ref);
    await access(candidate);
  }
});

test('README states project scope honestly and points to live Pages and docs',()=>{
  assert.match(readme,/https:\/\/gracianb\.github\.io\/project-ohana\//);
  assert.match(readme,/not a claim that the full game or multiplayer is finished/i);
  assert.match(readme,/Closing Kilo's V1 scope does \*\*not\*\* mean the entire game's V1 or multiplayer is complete/i);
  assert.match(readme,/docs\/KILO-V1\.md/);
  assert.match(readme,/docs\/CHARACTER-PHASES\.md/);
  assert.doesNotMatch(readme,/V460 permanece en revisión/i);
});
