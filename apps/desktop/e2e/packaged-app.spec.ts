import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { _electron as electron, expect, test } from '@playwright/test';

const appRoot = join(__dirname, '..');
const pkg = JSON.parse(readFileSync(join(appRoot, 'package.json'), 'utf8')) as {
  productName: string;
  version: string;
};

/** Path of the executable produced by `electron-builder --dir` (the `package` target). */
function packagedExecutable(): string {
  const release = join(appRoot, 'release');
  const name = pkg.productName;
  const candidates =
    process.platform === 'win32'
      ? [join(release, 'win-unpacked', `${name}.exe`)]
      : process.platform === 'darwin'
        ? ['mac-arm64', 'mac', 'mac-universal'].map((dir) =>
            join(release, dir, `${name}.app`, 'Contents', 'MacOS', name),
          )
        : [join(release, 'linux-unpacked', name.toLowerCase().replaceAll(' ', '-'))];

  const found = candidates.find((path) => existsSync(path));
  if (!found) {
    throw new Error(
      `Packaged app not found. Run the "package" target first. Looked in:\n${candidates.join('\n')}`,
    );
  }
  return found;
}

test('packaged app starts and reports its version', async () => {
  const app = await electron.launch({ executablePath: packagedExecutable() });
  try {
    const window = await app.firstWindow();
    await expect(window.getByTestId('build-status')).toHaveText('Build OK');
    await expect(window.getByTestId('app-version')).toHaveText(`v${pkg.version}`);
    await expect(window).toHaveTitle(`${pkg.productName} v${pkg.version}`);
  } finally {
    await app.close();
  }
});
