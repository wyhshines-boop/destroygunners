import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import downloads from './r2-downloads.json';
import testRelease from './test-release.json';

function release(file: string) {
	const manifest = JSON.parse(readFileSync(resolve('public/community', file), 'utf8'));
	const apk = downloads.files.find(entry =>
		entry.sha256 === manifest.sha256 && downloads.public_url + '/' + entry.key === manifest.apk_url
	);
	if (!apk || !Number.isInteger(manifest.version_code)) throw new Error('Invalid release manifest ' + file);
	return { build: manifest.version_code as number, apk_path: apk.path, force: manifest.force_update === true };
}

export const standardRelease = release('latest.json');
export const geckoRelease = release('latest-gecko.json');
export const hasNewTest = testRelease.build > Math.max(standardRelease.build, geckoRelease.build);
export { testRelease };
