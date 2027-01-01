import { createClient } from '@hey-api/openapi-ts';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import config from './openapi-ts.config.mts';

/*
 * `npm run api:check` fails when the client in src/app/api/generated is not the one that Backend/openapi.json gives today:
 * the API has changed, or somebody has edited the client by hand. It needs no git, so it also works before a commit.
 */
const folder = join(import.meta.dirname, 'src/app/api/generated');

function read(): Map<string, string> {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
  return new Map(files.map((file) => [relative(folder, file), readFileSync(file, 'utf8')]));
}

const before = read();
await createClient(await config);
const after = read();
const changed = [...new Set([...before.keys(), ...after.keys()])].filter(
  (file) => before.get(file) !== after.get(file),
);
if (changed.length > 0) {
  console.error(
    `The client did not fit Backend/openapi.json. It is written again: ${changed.join(', ')}`,
  );
  process.exitCode = 1;
}
