import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { heroCard, inventoryCard, questCard, statusCard } from '../src/cards.mjs';
import { textRows, textWidth } from '../src/font.mjs';
import { fetchPlayer, levelFrom } from '../src/player.mjs';
import { END, START, readmeBlock, replaceBlock } from '../src/readme.mjs';
import { PALETTE, SPRITES } from '../src/sprites.mjs';
import { pixels, sprite, text } from '../src/svg.mjs';

const config = JSON.parse(await readFile(new URL('../config.json', import.meta.url), 'utf8'));
const player = { level: 10, progress: 0.5, daysLeft: 180, contributions: 12345, pullRequests: 1490, stars: 100, followers: 500 };
const reply = (body, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => body });
const user = {
  createdAt: '2016-12-16T00:00:00Z', followers: { totalCount: 5 },
  contributionsCollection: { contributionCalendar: { totalContributions: 42 } },
  repositories: { nodes: [{ stargazerCount: 1 }, { stargazerCount: 2 }] },
};
const fakeFetch = (graph, search = { total_count: 7 }) => async (url) => reply(url.endsWith('graphql') ? graph : search);

test('sprites are rectangular and use known colours', () => {
  for (const [name, rows] of Object.entries(SPRITES)) {
    for (const row of rows) {
      assert.equal(row.length, rows[0].length, `${name}: "${row}"`);
      for (const key of row.replaceAll('.', '')) assert.ok(PALETTE[key], `${name}: ${key}`);
    }
  }
});

test('font measures what it draws and rejects unsupported characters', () => {
  assert.equal(textRows('ab')[0].length * 2, textWidth('ab', 2));
  assert.equal(textWidth('', 2), 0);
  assert.throws(() => textRows('é'), /no glyph/);
});

test('drawing helpers fail loudly on bad input', () => {
  assert.throws(() => text('too long', 0, 0, { maxWidth: 10 }), /limit/);
  assert.throws(() => sprite('dragon', 0, 0, 1), /Unknown sprite/);
  assert.throws(() => pixels(['z'], 0, 0, 1, {}), /palette/);
});

test('level goes up exactly on the anniversary', () => {
  const at = (now) => levelFrom('2016-12-16T00:00:00Z', new Date(now));
  assert.equal(at('2026-12-15T23:59:59Z').level, 9);
  assert.deepEqual(at('2026-12-16T00:00:00Z'), { level: 10, progress: 0, daysLeft: 365 });
  assert.throws(() => levelFrom('nope'), /Invalid/);
});

test('fetchPlayer maps the API and rejects failures', async () => {
  const now = new Date('2026-12-28T00:00:00Z');
  const result = await fetchPlayer('x', 't', { fetchImpl: fakeFetch({ data: { user } }), now });
  assert.deepEqual([result.level, result.contributions, result.pullRequests, result.stars, result.followers], [10, 42, 7, 3, 5]);
  await assert.rejects(fetchPlayer('x', ''), /GITHUB_TOKEN/);
  await assert.rejects(fetchPlayer('x', 't', { fetchImpl: async () => reply({}, false) }), /API 500/);
  await assert.rejects(fetchPlayer('x', 't', { fetchImpl: fakeFetch({ data: { user: null } }) }), /GraphQL/);
  await assert.rejects(fetchPlayer('x', 't', { fetchImpl: fakeFetch({ data: { user } }, {}) }), /total_count/);
});

test('cards render the real config without external resources', () => {
  const cards = [heroCard(config, player), statusCard(config, player), inventoryCard(config), ...config.quests.map(questCard)];
  for (const svg of cards) {
    assert.match(svg, /^<svg .*<title>.+<\/title>.*<\/svg>\n$/s);
    assert.doesNotMatch(svg, /undefined|NaN|href=|@import|<script/);
  }
});

test('README block is replaced in place and escaped', () => {
  const block = readmeBlock({ ...config, name: 'A "B" <C>' }, player);
  assert.match(block, /A &quot;B&quot; &lt;C&gt;/);
  assert.equal(replaceBlock(`top\n${START}old${END}\nend`, block), `top\n${block}\nend`);
  assert.throws(() => replaceBlock('none', block), /must contain/);
});
