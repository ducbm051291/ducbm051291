import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { heroCard, inventoryCard, questCard, statusCard } from './src/cards.mjs';
import { fetchPlayer } from './src/player.mjs';
import { readmeBlock, replaceBlock } from './src/readme.mjs';

const root = new URL('../', import.meta.url);
const config = JSON.parse(await readFile(new URL('rpg/config.json', root), 'utf8'));
const player = await fetchPlayer(config.username, process.env.GITHUB_TOKEN);

// Render everything before writing, so a failure leaves the published cards intact.
const cards = {
  hero: heroCard(config, player),
  status: statusCard(config, player),
  inventory: inventoryCard(config),
  ...Object.fromEntries(config.quests.map((quest) => [`quest-${quest.id}`, questCard(quest)])),
};
const readmeUrl = new URL('README.md', root);
const readme = replaceBlock(await readFile(readmeUrl, 'utf8'), readmeBlock(config, player));

await mkdir(new URL('rpg/cards/', root), { recursive: true });
await Promise.all([
  ...Object.entries(cards).map(([name, svg]) => writeFile(new URL(`rpg/cards/${name}.svg`, root), svg)),
  writeFile(readmeUrl, readme),
]);
