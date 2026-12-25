import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

async function loadTypeScript(relativePath) {
  const source = await readFile(new URL(relativePath, import.meta.url), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
}

const { LESSON_BRIEFINGS } = await loadTypeScript('../src/data/lessonBriefings.ts');
const { videoSegmentKey, videoWatchUrl, videoEmbedUrl, formatVideoTime } =
  await loadTypeScript('../src/lib/lessonVideoLinks.ts');

test('every motion and creative development lesson has a complete guided segment', () => {
  const expected = [];
  for (const prefix of ['m', 'cd']) {
    const counts = prefix === 'm' ? [3, 3, 2, 2, 3, 4] : [2, 2, 2, 2, 3, 3];
    counts.forEach((count, phase) => {
      for (let lesson = 1; lesson <= count; lesson++) expected.push(`${prefix}-${phase + 1}-${lesson}`);
    });
  }
  assert.deepEqual(Object.keys(LESSON_BRIEFINGS).sort(), expected.sort());
  for (const [id, video] of Object.entries(LESSON_BRIEFINGS)) {
    assert.match(video.videoId, /^[\w-]{11}$/, id);
    for (const field of ['title', 'channel', 'focusTag', 'predict', 'applyNow', 'debug', 'proof']) {
      assert.ok(video[field]?.trim(), `${id}: ${field}`);
    }
    assert.ok(Number.isInteger(video.startSeconds) && video.startSeconds >= 0, id);
    assert.ok(video.endSeconds > video.startSeconds && video.endSeconds <= video.videoLengthSeconds, id);
  }
});

test('embedded and fallback links start at the selected segment', () => {
  const video = LESSON_BRIEFINGS['m-1-1'];
  const embed = new URL(videoEmbedUrl(video));
  const watch = new URL(videoWatchUrl(video));
  assert.equal(embed.searchParams.get('start'), String(video.startSeconds));
  assert.equal(embed.searchParams.get('end'), String(video.endSeconds));
  assert.equal(watch.searchParams.get('t'), `${video.startSeconds}s`);
  assert.equal(formatVideoTime(286), '4:46');
});

test('watch state is scoped to both lesson and segment', () => {
  const video = LESSON_BRIEFINGS['m-1-1'];
  assert.notEqual(videoSegmentKey('m-1-1', video), videoSegmentKey('job-playbook:motion', video));
  assert.notEqual(videoSegmentKey('m-1-1', video), videoSegmentKey('m-1-1', { ...video, startSeconds: 0 }));
});
