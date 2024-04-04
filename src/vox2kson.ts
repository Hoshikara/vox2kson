import { readFileSync } from 'fs';
import * as kson from './kson/types';
import * as ksonImpl from './kson/impl';

function normalizeBeat(v: string | number): number {
  if (typeof v === 'string') {
    v = parseInt(v);
  }

  // TODO: Why is this 48?
  return (v / 48) * kson.PULSE_RESOLUTION;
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

function mapPulsesByMeasureIdx(
  pulsesByMeasureIdx: kson.Pulse[],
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

    pulses += numBeats * kson.PULSE_RESOLUTION;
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

function getPulseFromTiming(timing: string, pulsesByMeasureIdx: kson.Pulse[]) {
  const [measure, beat, subBeat] = timing.split(',');
  const startPulse = pulsesByMeasureIdx[parseInt(measure) - 1];
  const beatOffset = (parseInt(beat) - 1) * kson.PULSE_RESOLUTION;
  const subBeatOffset = normalizeBeat(subBeat);

  return startPulse + beatOffset + subBeatOffset;
}

function getBpm(
  data: string[],
  i: number,
  pulsesByMeasureIdx: kson.Pulse[]
): kson.ByPulse<kson.Pulse>[] {
  const bpmInfo: kson.ByPulse<kson.Pulse>[] = [];

  while (data[i] !== '#END') {
    const [timing, bpm] = data[i].split(/\t/);

    bpmInfo.push([
      getPulseFromTiming(timing, pulsesByMeasureIdx),
      parseFloat(bpm),
    ]);

    i++;
  }

  return bpmInfo;
}

function vox2kson(filename: string): ksonImpl.Chart {
  const data = readFileSync(filename).toString().split(/\r?\n/);
  const chart = new ksonImpl.Chart();
  const tracks: Array<any>[] = [];
  // Used to simplify some parsing since the pulses between measures are
  // are not guaranteed to be consistent due to time signature changes
  const pulsesByMeasureIdx: kson.Pulse[] = [];

  for (let i = 0; i < 8; i++) {
    tracks.push([]);
  }

  data.forEach((line, i) => {
    switch (line) {
      case '#BEAT INFO':
        chart.beat.time_sig = getTimeSigs(data, i + 1);

        mapPulsesByMeasureIdx(
          pulsesByMeasureIdx,
          chart.beat.time_sig,
          getEndMeasure(data)
        );

        break;
      case '#BPM INFO':
        // Relying on '#BEAT INFO' to be parsed first
        chart.beat.bpm = getBpm(data, i + 1, pulsesByMeasureIdx);

        break;
      default:
        // Avoid '#TRACK AUTO TAB' and the like
        // if (line.startsWith('#TRACK') && line.split(' ').length === 1) {
        //   const trackNum = parseInt(line.split('#TRACK')[1]);

        //   parseInfo(tracks[trackNum - 1], data, i + 1);
        // }

        break;
    }
  });

  return chart;
}

vox2kson('input.vox');
