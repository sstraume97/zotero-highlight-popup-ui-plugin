'use strict';

// Lager oppdateringsmanifestet (updates.json) som Zotero leser fra update_url
// i addon/manifest.json. Kjøres av .github/workflows/release.yml.
//
//   node scripts/make-updates.js <fil.xpi> <nedlastingsadresse for XPI-en>

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const [xpi, link] = process.argv.slice(2);
if (!xpi || !link) {
	console.error('Bruk: node scripts/make-updates.js <fil.xpi> <nedlastingsadresse>');
	process.exit(1);
}

const manifestPath = path.join(__dirname, '..', 'addon', 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const { id, strict_min_version, strict_max_version } = manifest.applications.zotero;
const hash = crypto.createHash('sha256').update(fs.readFileSync(xpi)).digest('hex');

const updates = {
	addons: {
		[id]: {
			updates: [
				{
					version: manifest.version,
					update_link: link,
					update_hash: 'sha256:' + hash,
					applications: { zotero: { strict_min_version, strict_max_version } },
				},
			],
		},
	},
};

process.stdout.write(JSON.stringify(updates, null, 2) + '\n');
