import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'fs';

const DST_FOLDER = 'sdvx_plus_filtered';
const sdvxPlusFolders = readdirSync('sdvx_plus');

sdvxPlusFolders.forEach((folder) => {
	const files = readdirSync(`sdvx_plus/${folder}`);
	// Use regex where jacket could be d.png where d is a digit
	const jackets = files.filter((filename) => {
		if (!filename.endsWith('.png')) return false;

		const withoutExt = filename.split('.')[0];

		return !isNaN(parseInt(withoutExt[withoutExt.length - 1]));
	});

	files.forEach((filename) => {
		if (filename.endsWith('.vox')) {
			const dst = `${DST_FOLDER}/${folder}`;
			const withoutExt = filename.split('.')[0];
			const name = `${withoutExt.slice(-2, -1)}.vox`;

			if (!existsSync(dst)) {
				mkdirSync(dst);
			}

			copyFileSync(`sdvx_plus/${folder}/${filename}`, `${dst}/${name}`);
		}
	});

	jackets.forEach((filename) => {
		const dst = `${DST_FOLDER}/${folder}`;
		const ext = filename.split('.')[1];
		const name = 'jk_' + filename.slice(-5, -4) + '.' + ext;

		copyFileSync(`sdvx_plus/${folder}/${filename}`, `${dst}/${name}`);
	});
});
