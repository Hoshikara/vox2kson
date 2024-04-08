import { readdirSync, readFileSync, writeFileSync } from 'fs';
import * as kson from '../kson-ts/types';
import * as ksonImpl from '../kson-ts/impl';

// Used to simplify some parsing since the pulses between measures are
// are not guaranteed to be consistent due to time signature changes
const pulsesByMeasureIdx: kson.Pulse[] = [];

// Self-documenting constants
const MEASURE_RESOLUTION = kson.PULSE_RESOLUTION;
const BEAT_RESOLUTION = MEASURE_RESOLUTION / 4;

// Helper function for sub-beats that are provided as the denominator
// of a fraction
function convertToPulses(v: string | number): number {
	if (typeof v === 'string') {
		v = parseInt(v);
	}

	// Smallest a sub-beat in .vox files can be is 1/48
	// Beat resolution = 240 * 1/48 = 5
	// Pulse resolution = 960 / 5 = 192
	// This lines up with the smallest increment being 1/192
	// Return percentage of a beat * the pulse resolution of a beat
	return (v / 48) * BEAT_RESOLUTION;
}

function getEndMeasure(data: string[]): number {
	for (let i = 0; i < data.length; i++) {
		if (data[i] === '#END POSITION') {
			return parseInt(data[i + 1].split(',')[0]);
		}
	}

	// Ideally never gets returned
	return -1;
}

// Using time signature data, generates starting pulse for each measure
function generatePulsesByMeasureIdx(
	timeSigs: kson.ByMeasureIdx<kson.TimeSig>[],
	endMeasure: number
) {
	const numBeatsByTimeSigIdx: { [index: number]: number } = {};

	timeSigs.forEach(([measureIdx, [n]]) => {
		numBeatsByTimeSigIdx[measureIdx] = n;
	});

	let numBeats = numBeatsByTimeSigIdx[0];
	let pulses = 0;

	for (let i = 0; i < endMeasure; i++) {
		numBeats = numBeatsByTimeSigIdx[i] ?? numBeats;

		pulsesByMeasureIdx.push(pulses);

		pulses += numBeats * (kson.PULSE_RESOLUTION / 4);
	}
}

function getTimeSigs(
	data: string[],
	i: number
): kson.ByMeasureIdx<kson.TimeSig>[] {
	const timeSigs: kson.ByMeasureIdx<kson.TimeSig>[] = [];

	while (data[i] !== '#END') {
		const [timing, n, d] = data[i].split(/\t/);

		timeSigs.push([
			parseInt(timing.split(',')[0]) - 1,
			[parseInt(n), parseInt(d)],
		]);

		i++;
	}

	return timeSigs;
}

function getPulseFromTiming(timing: string) {
	const [measure, beat, subBeat] = timing.split(',');
	const startPulse = pulsesByMeasureIdx[parseInt(measure) - 1];
	const beatPulses = (parseInt(beat) - 1) * BEAT_RESOLUTION;
	const subBeatPulses = convertToPulses(subBeat);

	return startPulse + beatPulses + subBeatPulses;
}

function getBpm(data: string[], i: number): kson.ByPulse<kson.Pulse>[] {
	const bpmInfo: kson.ByPulse<kson.Pulse>[] = [];

	while (data[i] !== '#END') {
		const [timing, bpm] = data[i].split(/\t/);

		bpmInfo.push([getPulseFromTiming(timing), parseFloat(bpm)]);

		i++;
	}

	return bpmInfo;
}

function getNoteInfo(
	data: string[],
	i: number,
	notes: (kson.Pulse | kson.ButtonNote)[],
	fxKeySounds: number[] | null = null
) {
	while (data[i] !== '#END') {
		// TODO: Handle effects
		// Length is measured by sub-beats taken up by the note
		const [timing, length, effect] = data[i].split(/\t/);
		// Subtract a measure since .vox files are 1-indexed
		const startPulse = getPulseFromTiming(timing);

		if (parseInt(length) === 0) {
			notes.push(startPulse);
		} else {
			notes.push([startPulse, convertToPulses(length)]);
		}

		if (fxKeySounds) {
			fxKeySounds.push(parseInt(effect));
		}

		i++;
	}
}

function getNumLaserSegments(data: string[], startIdx: number): number {
	let i = 0;

	while (true) {
		const contents = data[startIdx + i].split(/\t/);

		i++;

		if (parseInt(contents[2]) === 2) {
			return i;
		}
	}

	// Ideally never gets returned
	return -1;
}

function getLaserInfo(
	data: string[],
	i: number,
	laser: kson.LaserSection[],
	laserExtras: number[][],
	voxVersion: number
) {
	while (data[i] !== '#END') {
		const numSegments = getNumLaserSegments(data, i);
		const v: kson.GraphSectionPoint[] = [];
		const extras: number[] = [];
		let startingPulse = -1;
		let wideFlag = -1;

		for (let j = 0; j < numSegments; j++) {
			const [timing, pos, point, _, effect, wideVal, __, extra] =
				data[i + j].split(/\t/);
			// Subtract a measure since .vox files are 1-indexed
			const currPulse = getPulseFromTiming(timing);
			let vf = null;
			let nextExtra = -1;

			if (j + 1 < numSegments && data[i + j + 1] !== '#END') {
				const currTiming = timing.split(',');
				const nextLine = data[i + j + 1].split(/\t/);
				const nextTiming = nextLine[0].split(',');

				if (
					currTiming[1] === nextTiming[1] &&
					currTiming[2] === nextTiming[2]
				) {
					nextExtra = parseInt(nextLine[7]);
					vf = parseFloat(nextLine[1]);
					j++;
				}
			}

			if (startingPulse === -1) {
				startingPulse = currPulse;
			}

			if (wideFlag === -1) {
				wideFlag = parseInt(wideVal);
			}

			extras.push(nextExtra !== -1 ? nextExtra : parseInt(extra) || 0);

			let p1 = parseFloat(pos);
			let p2 = vf ?? parseFloat(pos);

			if (voxVersion < 12) {
				p1 /= 127;
				p2 /= 127;
			}

			v.push([currPulse - startingPulse, [p1, p2], [0, 0]]);
		}

		laser.push([startingPulse, v, wideFlag]);
		laserExtras.push(extras);
		i += numSegments;
	}
}

function vox2kson(filename: string): ksonImpl.Chart {
	const data = readFileSync(filename).toString().split(/\r?\n/);
	const chart = new ksonImpl.Chart();
	const fxKeySounds: [number[], number[]] = [[], []];
	const laserExtras: [number[][], number[][]] = [[], []];
	let voxVersion = 0;

	data.forEach((line, i) => {
		switch (line) {
			case '#FORMAT VERSION':
				voxVersion = parseInt(data[i + 1]);

				break;
			case '#BEAT INFO':
				chart.beat.time_sig = getTimeSigs(data, i + 1);

				generatePulsesByMeasureIdx(chart.beat.time_sig, getEndMeasure(data));

				break;
			case '#BPM INFO':
				// Relying on '#BEAT INFO' to be parsed first
				chart.beat.bpm = getBpm(data, i + 1);

				break;
			default:
				// Avoid '#TRACK AUTO TAB' and the like
				if (line.startsWith('#TRACK') && line.split(' ').length === 1) {
					const trackNum = parseInt(line.split('#TRACK')[1]);

					switch (trackNum) {
						case 3:
						case 4:
						case 5:
						case 6:
							// @ts-ignore
							getNoteInfo(data, i + 1, chart.note.bt[trackNum - 3]);

							break;
						case 2:
							// @ts-ignore
							getNoteInfo(
								data,
								i + 1,
								// @ts-ignore
								chart.note.fx[0],
								fxKeySounds[0]
							);

							break;
						case 7:
							// @ts-ignore
							getNoteInfo(
								data,
								i + 1,
								// @ts-ignore
								chart.note.fx[1],
								fxKeySounds[1]
							);

							break;
						case 1:
							getLaserInfo(
								data,
								i + 1,
								// @ts-ignore
								chart.note.laser[0],
								laserExtras[0],
								voxVersion
							);

							break;
						case 8:
							getLaserInfo(
								data,
								i + 1,
								// @ts-ignore
								chart.note.laser[1],
								laserExtras[1],
								voxVersion
							);

							break;
						default:
							break;
					}
				}

				break;
		}
	});

	chart.impl = {
		endMeasure: getEndMeasure(data),
		fxKeySounds,
		laserExtras,
	};

	const name = filename.split('/')[1].split('.')[0];

	writeFileSync(`output/${name}.json`, JSON.stringify(chart, null, 2));

	return chart;
}

readdirSync('vox').forEach((file) => {
	vox2kson(`vox/${file}`);
});
