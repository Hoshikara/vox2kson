import { readdirSync, writeFileSync } from 'fs';
import { vox2kson } from './vox2kson';

readdirSync('input').forEach((file) => {
	writeFileSync(
		`output/${file.split('.vox')[0]}.json`,
		JSON.stringify(vox2kson(`input/${file}`), null, 2)
	);
});
