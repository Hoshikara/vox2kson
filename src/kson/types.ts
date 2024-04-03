export type integer = number;

export const VERSION = '0.8.0';
export const PULSE_RESOLUTION: integer = 960;

export type Pulse = integer;
export type MeasureIdx = integer;

export interface kson {
  version: string;
  meta: MetaInfo;
  beat: BeatInfo;
  gauge?: GaugeInfo;
  note?: NoteInfo;
  audio?: AudioInfo;
  camera?: CameraInfo;
  bg?: BGInfo;
  editor?: EditorInfo;
  compat?: CompatInfo;
  impl?: ImplInfo;
}

export interface MetaInfo {
  title: string;
  title_translit?: string;
  title_img_filename?: string;
  artist: string;
  artist_translit?: string;
  artist_img_filename?: string;
  chart_author: string;
  difficulty: number | string;
  level: number;
  disp_bpm: string;
  std_bpm?: number;
  jacket_filename?: string;
  jacket_author?: string;
  icon_filename?: string;
  information?: string;
}

export interface BeatInfo {
  bpm: Iterable<ByPulse<Number>>;
  time_sig: Iterable<ByMeasureIdx<TimeSig>>;
  scroll_speed: Iterable<GraphPoint>;
}

export type TimeSig = [numerator: number, denominator: number];

export interface GaugeInfo {
  total: number;
}

export type ButtonNote = [y: Pulse, length: Pulse];
export type LaserSection = [
  y: Pulse,
  v: Iterable<GraphSectionPoint>,
  w: number
];

export interface NoteInfo {
  bt?: [
    Iterable<ButtonNote>,
    Iterable<ButtonNote>,
    Iterable<ButtonNote>,
    Iterable<ButtonNote>
  ];
  fx?: [Iterable<ButtonNote>, Iterable<ButtonNote>];
  laser?: [Iterable<LaserSection>, Iterable<LaserSection>];
}

export interface AudioInfo {
  bgm?: BGMInfo;
  key_sound?: KeySoundInfo;
  audio_effect?: AudioEffectInfo;
}

export interface BGMInfo {
  filename?: string;
  vol: number;
  offset: number;
  preview?: BPMPreviewInfo;
  legacy?: LegacyBPMInfo;
}

export interface BPMPreviewInfo {
  offset: number;
  duration: number;
}

export interface LegacyBPMInfo {
  fp_filenames: string[];
}

export interface KeySoundInfo {
  fx?: KeySoundFXInfo;
  laser?: KeySoundLaserInfo;
}

export interface KeySoundFXInfo {
  chip_event: KeySoundInvokeListFX;
}

export interface KeySoundInvokeListFX {
  [filename: string]: [
    Iterable<ByPulse<KeySoundInvokeFX>>,
    Iterable<ByPulse<KeySoundInvokeFX>>
  ];
}

export interface KeySoundInvokeFX {
  vol: number;
}

export interface KeySoundLaserInfo {
  vol: Iterable<ByPulse<number>>;
  slam_event?: KeySoundInvokeListLaser;
  legacy?: KeySoundLaserLegacyInfo;
}

export interface KeySoundInvokeListLaser {
  slam_up: Iterable<Pulse>;
  slam_down: Iterable<Pulse>;
  slam_swing: Iterable<Pulse>;
  slam_mute: Iterable<Pulse>;
}

export interface KeySoundLaserLegacyInfo {
  vol_auto?: boolean;
}

export interface AudioEffectInfo {
  fx?: AudioEffectFXInfo;
  laser?: AudioEffectLaserInfo;
}

export interface AudioEffectFXInfo {
  def?: Record<string, AudioEffectDef>;
  param_change?: Record<string, Record<string, Iterable<ByPulse<string>>>>;
  long_event?: [
    Iterable<Record<string, number | ByPulse<Record<string, string>>>>,
    Iterable<Record<string, number | ByPulse<Record<string, string>>>>
  ];
}

export interface AudioEffectLaserInfo {
  def?: Record<string, AudioEffectDef>;
  param_change?: Record<string, Record<string, Iterable<ByPulse<string>>>>;
  pulse_event?: Record<string, Iterable<Pulse>>;
  peaking_filter_delay: number;
}

export interface AudioEffectDef {
  type: string;
  v?: Record<string, string>;
}

export interface CameraInfo {
  tilt?: TiltInfo;
  cam?: CamInfo;
}

export interface TiltInfo {
  scale: Iterable<ByPulse<number>>;
  manual?: Iterable<ByPulse<Iterable<GraphSectionPoint>>>;
  keep: Iterable<ByPulse<boolean>>;
}

export interface CamInfo {
  body?: CamGraphs;
  pattern?: CamPatternInfo;
}

export interface CamGraphs {
  zoom?: Iterable<GraphPoint>;
  shift_x?: Iterable<GraphPoint>;
  rotation_x?: Iterable<GraphPoint>;
  rotation_z?: Iterable<GraphPoint>;
  center_split?: Iterable<GraphPoint>;
}

export interface CamPatternInfo {
  laser?: CamPatternLaserInfo;
}

export interface CamPatternLaserInfo {
  slam_event?: CamPatternLaserInvokeList;
}

export interface CamPatternLaserInvokeList {
  spin?: Iterable<CamPatternInvokeSpin>;
  half_spin?: Iterable<CamPatternInvokeSpin>;
  swing?: Iterable<CamPatternInvokeSwing>;
}

export type CamPatternInvokeSpin = [y: Pulse, direction: -1 | 1, length: Pulse];

export type CamPatternInvokeSwing = [
  y: Pulse,
  direction: -1 | 1,
  length: Pulse,
  v?: CamPatternInvokeSpinValue
];

export interface CamPatternInvokeSpinValue {
  scale: number;
  repeat: number;
  decay_order: number;
}

export interface BGInfo {
  filename?: string;
  offset: number;
  legacy?: LegacyBGInfo;
}

export interface LegacyBGInfo {
  bg?: [KSHBGInfo, KSHBGInfo];
  layer?: KSHLayerInfo;
  movie: KSHMovieInfo;
}

export interface KSHBGInfo {
  filename?: string;
}

export interface KSHLayerInfo {
  filename?: string;
  duration: number;
  rotation?: KSHLayerRotationInfo;
}

export interface KSHLayerRotationInfo {
  tilt: boolean;
  spin: boolean;
}

export interface KSHMovieInfo {
  filename?: string;
  offset: number;
}

export interface EditorInfo {
  app_name?: string;
  app_version?: string;
  comment?: Iterable<ByPulse<string>>;
}

export interface CompatInfo {
  ksh_version?: string;
  ksh_unknown?: KSHUnknownInfo;
}

export interface KSHUnknownInfo {
  meta?: { [name: string]: string };
  option?: { [name: string]: ByPulse<string>[] };
  line?: ByPulse<string>[];
}

export interface ImplInfo {}

export type ByPulse<T> = [y: Pulse, v: T];

export type ByMeasureIdx<T> = [idx: MeasureIdx, v: T];

export type GraphValue = [v: number, vf: number];

export type GraphCurveValue = [a: number, b: number];

export type GraphPoint = [y: Pulse, v: GraphValue, curve: GraphCurveValue];

export type GraphSectionPoint = [
  ry: Pulse,
  v: GraphValue,
  curve: GraphCurveValue
];
