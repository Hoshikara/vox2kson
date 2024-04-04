import * as kson from './types';

export class Chart implements kson.kson {
  version: string = kson.VERSION;
  meta: kson.MetaInfo;
  beat: kson.BeatInfo;
  gauge?: kson.GaugeInfo | undefined;
  note?: kson.NoteInfo | undefined;
  audio?: kson.AudioInfo | undefined;
  camera?: kson.CameraInfo | undefined;
  bg?: kson.BGInfo | undefined;
  editor?: kson.EditorInfo | undefined;
  compat?: kson.CompatInfo | undefined;
  impl?: kson.ImplInfo | undefined;

  constructor() {
    this.meta = new MetaInfo();
    this.beat = new BeatInfo();
    this.gauge = new GaugeInfo();
    this.note = new NoteInfo();
    this.audio = new AudioInfo();
    this.camera = new CameraInfo();
    this.bg = new BGInfo();
    this.editor = new EditorInfo();
    this.compat = new CompatInfo();
  }
}

export class MetaInfo implements kson.MetaInfo {
  title: string;
  title_translit?: string | undefined;
  title_img_filename?: string | undefined;
  artist: string;
  artist_translit?: string | undefined;
  chart_author: string;
  difficulty: number | string;
  level: number;
  disp_bpm: string;
  std_bpm?: number | undefined;
  jacket_filename?: string | undefined;
  jacket_author?: string | undefined;
  icon_filename?: string | undefined;
  information?: string | undefined;

  constructor() {
    this.title = '';
    this.artist = '';
    this.chart_author = '';
    this.difficulty = 0;
    this.level = 0;
    this.disp_bpm = '';
  }
}

export class BeatInfo implements kson.BeatInfo {
  bpm: kson.ByPulse<kson.Pulse>[] = [];
  time_sig: kson.ByMeasureIdx<kson.TimeSig>[] = [[0, [4, 4]]];
  scroll_speed: kson.GraphPoint[] = [[0, [1.0, 1.0], [0.0, 0.0]]];

  constructor() {}
}

export class GaugeInfo implements kson.GaugeInfo {
  total: number = 0;

  constructor() {}
}

export class NoteInfo implements kson.NoteInfo {
  bt?: [
    kson.ButtonNote[],
    kson.ButtonNote[],
    kson.ButtonNote[],
    kson.ButtonNote[]
  ] = [[], [], [], []];
  fx?: [kson.ButtonNote[], kson.ButtonNote[]] = [[], []];
  laser?: [kson.LaserSection[], kson.LaserSection[]] = [[], []];

  constructor() {}
}

export class AudioInfo implements kson.AudioInfo {
  bgm?: kson.BGMInfo | undefined;
  key_sound?: kson.KeySoundInfo | undefined;
  audio_effect?: kson.AudioEffectInfo | undefined;

  constructor() {}
}

export class BGMInfo implements kson.BGMInfo {
  filename?: string | undefined;
  vol: number;
  offset: number;
  preview?: kson.BPMPreviewInfo | undefined;
  legacy?: kson.LegacyBPMInfo | undefined;

  constructor() {
    this.vol = 0;
    this.offset = 0;
  }
}

export class BPMPreviewInfo implements kson.BPMPreviewInfo {
  offset: number;
  duration: number;

  constructor() {
    this.offset = 0;
    this.duration = 0;
  }
}

export class LegacyBPMInfo implements kson.LegacyBPMInfo {
  fp_filenames: string[] = [];

  constructor() {}
}

export class KeySoundInfo implements kson.KeySoundInfo {
  fx?: kson.KeySoundFXInfo | undefined;
  laser?: kson.KeySoundLaserInfo | undefined;

  constructor() {}
}

export class KeySoundFXInfo implements kson.KeySoundFXInfo {
  chip_event: kson.KeySoundInvokeListFX = {};

  constructor() {}
}

export class KeySoundInvokeFX implements kson.KeySoundInvokeFX {
  vol: number;

  constructor() {
    this.vol = 0;
  }
}

export class KeySoundLaserInfo implements kson.KeySoundLaserInfo {
  vol: kson.ByPulse<number>[] = [];
  slam_event?: kson.KeySoundInvokeListLaser | undefined;
  legacy?: kson.KeySoundLaserLegacyInfo | undefined;

  constructor() {}
}

export class KeySoundInvokeListLaser implements kson.KeySoundInvokeListLaser {
  slam_up: kson.Pulse[] = [];
  slam_down: kson.Pulse[] = [];
  slam_swing: kson.Pulse[] = [];
  slam_mute: kson.Pulse[] = [];

  constructor() {}
}

export class KeySoundLaserLegacyInfo implements kson.KeySoundLaserLegacyInfo {
  vol_auto?: boolean | undefined;

  constructor() {}
}

export class AudioEffectInfo implements kson.AudioEffectInfo {
  fx?: kson.AudioEffectFXInfo | undefined;
  laser?: kson.AudioEffectLaserInfo | undefined;

  constructor() {}
}

export class AudioEffectFXInfo implements kson.AudioEffectFXInfo {
  def?: Record<string, kson.AudioEffectDef> | undefined;
  param_change?:
    | Record<string, Record<string, kson.ByPulse<string>[]>>
    | undefined;
  long_event?:
    | [
        Record<string, number | kson.ByPulse<Record<string, string>>>[],
        Record<string, number | kson.ByPulse<Record<string, string>>>[]
      ]
    | undefined;

  constructor() {}
}

export class AudioEffectLaserInfo implements kson.AudioEffectLaserInfo {
  def?: Record<string, kson.AudioEffectDef> | undefined;
  param_change?:
    | Record<string, Record<string, kson.ByPulse<string>[]>>
    | undefined;
  pulse_event?: Record<string, kson.Pulse[]> | undefined;
  peaking_filter_delay: number;

  constructor() {
    this.peaking_filter_delay = 0;
  }
}

export class CameraInfo implements kson.CameraInfo {
  tilt?: kson.TiltInfo | undefined;
  cam?: kson.CamInfo | undefined;

  constructor() {}
}

export class TiltInfo implements kson.TiltInfo {
  scale: kson.ByPulse<number>[] = [];
  manual?: kson.ByPulse<kson.GraphSectionPoint[]>[] | undefined;
  keep: kson.ByPulse<boolean>[] = [];

  constructor() {}
}

export class CamInfo implements kson.CamInfo {
  body?: kson.CamGraphs | undefined;
  pattern?: kson.CamPatternInfo | undefined;

  constructor() {}
}

export class CamGraphs implements kson.CamGraphs {
  zoom?: kson.GraphPoint[] | undefined;
  shift_x?: kson.GraphPoint[] | undefined;
  rotation_x?: kson.GraphPoint[] | undefined;
  rotation_z?: kson.GraphPoint[] | undefined;
  center_split?: kson.GraphPoint[] | undefined;

  constructor() {}
}

export class CamPatternInfo implements kson.CamPatternInfo {
  laser?: kson.CamPatternLaserInfo | undefined;

  constructor() {}
}

export class CamPatternLaserInfo implements kson.CamPatternLaserInfo {
  slam_event?: kson.CamPatternLaserInvokeList | undefined;

  constructor() {}
}

export class CamPatternLaserInvokeList
  implements kson.CamPatternLaserInvokeList
{
  spin?: kson.CamPatternInvokeSpin[] | undefined;
  half_spin?: kson.CamPatternInvokeSpin[] | undefined;
  swing?: kson.CamPatternInvokeSwing[] | undefined;

  constructor() {}
}

export class BGInfo implements kson.BGInfo {
  filename?: string | undefined;
  offset: number;
  legacy?: kson.LegacyBGInfo | undefined;

  constructor() {
    this.offset = 0;
  }
}

export class LegacyBGInfo implements kson.LegacyBGInfo {
  bg?: [kson.KSHBGInfo, kson.KSHBGInfo] | undefined;
  layer?: kson.KSHLayerInfo | undefined;
  movie: kson.KSHMovieInfo;

  constructor() {
    this.movie = new KSHMovieInfo();
  }
}

export class KSHMovieInfo implements kson.KSHMovieInfo {
  filename?: string | undefined;
  offset: number;

  constructor() {
    this.offset = 0;
  }
}

export class EditorInfo implements kson.EditorInfo {
  app_name?: string | undefined;
  app_version?: string | undefined;
  comment?: kson.ByPulse<string>[] | undefined;

  constructor() {}
}

export class CompatInfo implements kson.CompatInfo {
  ksh_version?: string | undefined;
  ksh_unknown?: kson.KSHUnknownInfo | undefined;

  constructor() {}
}
