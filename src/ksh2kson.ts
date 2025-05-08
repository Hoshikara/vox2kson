import { PULSE_RESOLUTION, LaserSection } from "../kson-ts/types";
import { Chart } from "../kson-ts/impl";

type Metadata = {
	title: string;
	artist: string;
	effector: string;
	illustrator: string;
	jacket: string;
	difficulty: string;
	level: number;
	bpm: number;
};

function addMetadata(chart: Chart, lines: string[]) {
	const metadata = {} as Metadata;

	for (const line of lines) {
		if (line === "--") break;

		const [key, value] = line.split("=");

		switch (key) {
			case "artist":
				chart.meta.artist = value;

				break;
			case "illustrator":
				chart.meta.jacket_author = value;

				break;
			case "jacket":
				chart.meta.jacket_filename = value;

				break;
			case "difficulty":
				chart.meta.difficulty = value;

				break;
			case "effect":
				chart.meta.chart_author = value;

				break;
			case "level":
				chart.meta.level = Number(value);

				break;
			case "t":
				if (!value.includes("-")) {
					chart.beat.bpm.push([0, Number(value)]);
				}

				chart.meta.disp_bpm = value;

				break;
			default:
				break;
		}
	}

	return metadata;
}

function isBeatLine(line: string) {
	return (
		line.length > 9 &&
		(line[0] === "0" || line[0] === "1" || line[0] === "2") &&
		line[4] === "|" &&
		line[7] === "|"
	);
}

function getMeasures(lines: string[]) {
	const measures = [] as string[][];
	let currMeasure = [] as string[];
	let i = 0;

	while (lines[i] !== "--") i++;

	for (const line of lines.slice(i + 1)) {
		if (line === "--") {
			measures.push(currMeasure);
			currMeasure = [];
		} else {
			currMeasure.push(line);
		}
	}

	return measures;
}

function laserCharToValue(char: string) {
	const code = char.charCodeAt(0);
	let val = 0;

	if (code >= 48 && code <= 57) {
		val = code - 48;
	} else if (code >= 65 && code <= 90) {
		val = code - 65 + 10;
	} else if (code >= 97 && code <= 111) {
		val = code - 97 + 36;
	}

	return val / 50;
}

export function ksh2kson(file: string) {
	const chart = new Chart();
	const lines = file.split(/\r?\n/);
	const fxKeySounds = [[], []] as number[][];
	const measuresByPulse = [] as number[];
	const stopsByMeasure = {} as Record<number, [number, number][]>;
	const laserBuilder = [
		[0, [], 1],
		[0, [], 1],
	] as LaserSection[];
	const lastChar = ["0", "0", "0", "0", "0", "0", "-", "-"];
	const longY = [0, 0, 0, 0, 0, 0, 0, 0];
	let measureIdx = 0;
	let num = 4;
	let denom = 4;
	let y = 0;

	for (const line of lines) {
		if (line.includes("title=")) {
			chart.meta.title = line.split("=")[1];
		}
	}

	addMetadata(chart, lines);

	for (const measure of getMeasures(lines)) {
		const lineCount = measure.filter(isBeatLine).length;

		if (lineCount === 0) {
			continue;
		}

		const hasReadKeysound = [false, false];
		let hasReadNotes = false;
		let ticksPerLine = (PULSE_RESOLUTION * num) / denom / lineCount;

		measuresByPulse.push(y);

		for (const line of measure) {
			if (isBeatLine(line)) {
				hasReadNotes = true;

				// BT
				for (let i = 0; i < 4; i++) {
					if (line[i] === "1") {
						chart.note!.bt![i].push(y);
					} else if (line[i] === "2" && lastChar[i] !== "2") {
						longY[i] = y;
					} else if (line[i] !== "2" && lastChar[i] === "2") {
						const length = y - longY[i];

						chart.note!.bt![i].push([longY[i], length]);
					}

					lastChar[i] = line[i];
				}

				// FX
				for (let i = 0; i < 2; i++) {
					if (line[i + 5] === "2") {
						if (hasReadKeysound[i]) {
							fxKeySounds[i].push(1);
							hasReadKeysound[i] = false;
						} else {
							fxKeySounds[i].push(0);
						}

						chart.note!.fx![i].push(y);
					} else if (
						line[i + 5] === "0" &&
						lastChar[i + 4] !== "0" &&
						lastChar[i + 4] !== "2"
					) {
						const length = y - longY[i + 4];

						chart.note!.fx![i].push([longY[i + 4], length]);

						fxKeySounds[i].push(0);
					} else if (
						line[i + 5] !== "0" &&
						line[i + 5] !== "2" &&
						(lastChar[i + 4] === "0" || lastChar[i + 4] === "2")
					) {
						longY[i + 4] = y;
					}

					lastChar[i + 4] = line[i + 5];
				}

				// Lasers
				for (let i = 0; i < 2; i++) {
					if (line[i + 8] === "-" && lastChar[i + 6] !== "-") {
						// End the current laser section
						chart.note!.laser![i].push(laserBuilder[i]);

						laserBuilder[i] = [0, [], 1];
					}

					if (
						line[i + 8] !== "-" &&
						line[i + 8] !== ":" &&
						lastChar[i + 6] === "-"
					) {
						// Start of a new laser section
						const v = laserCharToValue(line[i + 8]);

						laserBuilder[i][0] = y;
						laserBuilder[i][1].push([0, [v, v], [0, 0]]);
					} else if (line[i + 8] !== ":" && line[i + 8] !== "-") {
						// Continue the current laser section
						const v = laserCharToValue(line[i + 8]);

						laserBuilder[i][1].push([y - laserBuilder[i][0], [v, v], [0, 0]]);
					}

					lastChar[i + 6] = line[i + 8];
				}

				y += ticksPerLine;
			} else if (line.includes("=")) {
				const [key, value] = line.split("=");

				if (key === "beat") {
					const [n, d] = value.split("/");
					const i = hasReadNotes ? measureIdx + 1 : measureIdx;

					num = Number(n);
					denom = Number(d);

					if (!hasReadNotes) {
						ticksPerLine = (PULSE_RESOLUTION * num) / denom / lineCount;
					}

					chart.beat.time_sig.push([i, [num, denom]]);
				} else if (key === "t") {
					chart.beat.bpm.push([y, Number(value)]);
				} else if (key === "stop") {
					const length = (Number(value) / 192) * PULSE_RESOLUTION;

					if (!stopsByMeasure[measureIdx]) {
						stopsByMeasure[measureIdx] = [
							[y - measuresByPulse[measureIdx], length],
						];
					} else {
						stopsByMeasure[measureIdx].push([
							y - measuresByPulse[measureIdx],
							length,
						]);
					}
				} else if (key === "laserrange_l") {
					laserBuilder[0][2] = Number(value[0]);
				} else if (key === "laserrange_r") {
					laserBuilder[1][2] = Number(value[0]);
				} else if (key === "fx-l_se") {
					hasReadKeysound[0] = true;
				} else if (key === "fx-r_se") {
					hasReadKeysound[1] = true;
				}
			}
		}

		measureIdx++;
	}

	for (let i = 0; i < 2; i++) {
		for (const section of chart.note!.laser![i]) {
			const forRemoval = [] as number[];
			let prev = section[1][0];

			for (const next of section[1].slice(1)) {
				if (next[0] - prev[0] <= PULSE_RESOLUTION / 32) {
					prev[1][1] = next[1][0];
					forRemoval.push(next[0]);

					if (forRemoval.includes(prev[0])) {
						forRemoval.splice(forRemoval.indexOf(prev[0]), 1);
					}
				}

				prev = next;
			}

			section[1] = section[1].filter((point) => !forRemoval.includes(point[0]));
		}
	}

	chart.impl = {
		fxKeySounds,
		endMeasure: measureIdx + 1,
		laserCurveTypes: [[], []],
		stops: stopsByMeasure,
	};

	return chart;
}
