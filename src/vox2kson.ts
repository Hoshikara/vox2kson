import { readFileSync } from 'fs';
import * as kson from '../kson-ts/types';
import * as ksonImpl from '../kson-ts/impl';

interface Measure {
	start: kson.Pulse;
	n: number;
	d: number;
}

// Convert sub-beat to pulse value
// Sub-beat is provided as the denominator of the division of a beat
function convertToPulses(v: string | number, measureData: Measure): number {
	if (typeof v === 'string') {
		v = parseInt(v);
	}

	const pulsesPerBeat = kson.PULSE_RESOLUTION / measureData.d;
	// I think this is correct?
	const beatDivisions = 48 * (4 / measureData.d);

	// Smallest a sub-beat in .vox files can be is 1/48
	// Beat resolution = 240 * 1/48 = 5
	// Pulse resolution = 960 / 5 = 192
	// This lines up with the smallest increment being 1/192
	// Return percentage of a beat * the pulse resolution of a beat
	// Pulse resolution varies depending on the time signature of the measure
	return (v / beatDivisions) * pulsesPerBeat;
}

function getEndMeasure(data: string[]): number {
	for (let i = 0; i < data.length; i++) {
		if (data[i] === '#END@POSITION') {
			return parseInt(data[i + 1].split(',')[0]);
		}
	}

	// Ideally never gets returned
	return -1;
}

// Generate an entry containing the start pulse and time signature of each measure
// using the time signature data provided in the .vox file
function generateMeasureData(
	measureData: Measure[],
	timeSigs: kson.ByMeasureIdx<kson.TimeSig>[],
	endMeasure: number
) {
	// So we don't have to iterate through the time signatures
	const timeSigsByIdx: { [index: number]: [number, number] } = {};

	timeSigs.forEach(([measureIdx, [n, d]]) => {
		timeSigsByIdx[measureIdx] = [n, d];
	});

	let pulse = 0;
	let n = timeSigsByIdx[0][0];
	let d = timeSigsByIdx[0][1];

	for (let i = 0; i < endMeasure; i++) {
		n = timeSigsByIdx[i]?.[0] ?? n;
		d = timeSigsByIdx[i]?.[1] ?? d;

		measureData.push({
			start: pulse,
			n,
			d,
		});

		// Increment by the number of pulses taken up by the current measure
		pulse += (kson.PULSE_RESOLUTION / d) * n;
	}
}

function getTimeSigs(
	data: string[],
	i: number
): kson.ByMeasureIdx<kson.TimeSig>[] {
	const timeSigs: kson.ByMeasureIdx<kson.TimeSig>[] = [];

	while (data[i] !== '#END') {
		const [timing, n, d] = data[i].split('@');

		timeSigs.push([
			parseInt(timing.split(',')[0]) - 1,
			[parseInt(n), parseInt(d)],
		]);

		i++;
	}

	return timeSigs;
}

function getPulseFromTiming(measureData: Measure[], timing: string) {
	const [measure, beat, subBeat] = timing.split(',');
	const data = measureData[parseInt(measure) - 1];
	const pulsesPerBeat = kson.PULSE_RESOLUTION / data.d;
	const beatPulseOffset = (parseInt(beat) - 1) * pulsesPerBeat;
	const subBeatPulseOffset = convertToPulses(subBeat, data);

	return data.start + beatPulseOffset + subBeatPulseOffset;
}

function getBpm(
	data: string[],
	i: number,
	measureData: Measure[]
): kson.ByPulse<kson.Pulse>[] {
	const bpmInfo: kson.ByPulse<kson.Pulse>[] = [];

	while (data[i] !== '#END') {
		const [timing, bpm] = data[i].split('@');
		const measureIdx = parseInt(timing.split(',')[0]) - 1;

		if (measureData[measureIdx]) {
			bpmInfo.push([measureData[measureIdx].start, parseFloat(bpm)]);
		}

		i++;
	}

	return bpmInfo;
}

function getNoteInfo(
	data: string[],
	i: number,
	measureData: Measure[],
	notes: (kson.Pulse | kson.ButtonNote)[],
	fxKeySounds: number[] | null = null
) {
	while (data[i] !== '#END') {
		const [timing, length, effect] = data[i].split('@');
		const startPulse = getPulseFromTiming(measureData, timing);
		// Measures in .vox files are 1-indexed
		const measureIdx = parseInt(timing.split(',')[0]) - 1;

		if (parseInt(length) === 0) {
			notes.push(startPulse);
		} else {
			notes.push([
				startPulse,
				convertToPulses(length, measureData[measureIdx]),
			]);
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
		// Edge case where the last laser segment doesn't have a proper ending flag
		if (!data[startIdx + i] || data[startIdx + i] === '#END') {
			return i;
		}

		const contents = data[startIdx + i].split('@');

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
	measureData: Measure[],
	laser: kson.LaserSection[],
	laserExtras: number[][],
	voxVersion: number
) {
	while (data[i] !== '#END' && !data[i].startsWith('#TRACK')) {
		const numSegments = getNumLaserSegments(data, i);
		const v: kson.GraphSectionPoint[] = [];
		const extras: number[] = [];
		let startingPulse = -1;
		let wideFlag = -1;

		for (let j = 0; j < numSegments; j++) {
			const [timing, pos, point, _, effect, wideVal, __, extra] =
				data[i + j].split('@');
			const currPulse = getPulseFromTiming(measureData, timing);
			let vf = null;
			let nextExtra = -1;

			if (j + 1 < numSegments && data[i + j + 1] !== '#END') {
				const currTiming = timing.split(',');
				const nextLine = data[i + j + 1].split('@');
				const nextTiming = nextLine[0].split(',');

				// Same timing means there's a slam
				if (
					currTiming[0] === nextTiming[0] &&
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

export function vox2kson(filename: string): ksonImpl.Chart {
	const data: string[] = [];
	const rawData = readFileSync(filename)
		.toString()
		.split(/\r?\n/)
		.filter((line) => line.trim() !== '' && !line.startsWith('//'));

	rawData.forEach((line) => {
		// Replace all spaces (multiplte) or tabs with '@'
		// This is to avoid splitting on spaces or tabs
		// as some data contains spaces
		data.push(line.replace(/\s+|\t/g, '@'));
	});

	const chart = new ksonImpl.Chart();
	const fxKeySounds: [number[], number[]] = [[], []];
	const laserExtras: [number[][], number[][]] = [[], []];
	// Used to simplify some parsing pulse distance between measures
	// are not always the same due to time signature changes
	const measureData: Measure[] = [];
	let voxVersion = 0;

	for (let i = 0; i < data.length; i++) {
		const line = data[i];
		let exit = false;

		switch (line) {
			case '#TRACK@AUTO@TAB':
				exit = true;

				break;
			case '#FORMAT@VERSION':
				voxVersion = parseInt(data[i + 1]);

				break;
			case '#BEAT@INFO':
				chart.beat.time_sig = getTimeSigs(data, i + 1);

				generateMeasureData(
					measureData,
					chart.beat.time_sig,
					getEndMeasure(data)
				);

				break;
			case '#BPM@INFO':
				// Relying on '#BEAT INFO' to be parsed first
				chart.beat.bpm = getBpm(data, i + 1, measureData);

				break;
			default:
				// Avoid '#TRACK AUTO TAB' and the like
				if (line.startsWith('#TRACK') && line.length === 7) {
					const trackNum = parseInt(line.split('#TRACK')[1]);

					switch (trackNum) {
						case 3:
						case 4:
						case 5:
						case 6:
							getNoteInfo(
								data,
								i + 1,
								measureData,
								// @ts-ignore
								chart.note.bt[trackNum - 3]
							);

							break;
						case 2:
							// @ts-ignore
							getNoteInfo(
								data,
								i + 1,
								measureData,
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
								measureData,
								// @ts-ignore
								chart.note.fx[1],
								fxKeySounds[1]
							);

							break;
						case 1:
							getLaserInfo(
								data,
								i + 1,
								measureData,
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
								measureData,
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

		if (exit) {
			break;
		}
	}

	chart.impl = {
		endMeasure: getEndMeasure(data),
		fxKeySounds,
		laserExtras,
	};

	return chart;
}
