import { readdirSync, writeFileSync } from 'fs';
import { vox2kson } from './vox2kson';

const BASE_FOLDER = 'sdvx_plus_filtered';

const songFolders = readdirSync(BASE_FOLDER);

songFolders.forEach((songFolder) => {
	const files = readdirSync(`${BASE_FOLDER}/${songFolder}`);

	files.forEach((filename) => {
		if (filename.endsWith('.vox')) {
			try {
				const converted = vox2kson(`${BASE_FOLDER}/${songFolder}/${filename}`);
				const newName = filename.replace('.vox', '.json');

				writeFileSync(
					`${BASE_FOLDER}/${songFolder}/${newName}`,
					JSON.stringify(converted, null, 2)
				);
			} catch (e) {
				console.error(
					`[CONVERTING ERROR] ${BASE_FOLDER}/${songFolder}/${filename}: ${e}`
				);
			}
		}
	});
});
