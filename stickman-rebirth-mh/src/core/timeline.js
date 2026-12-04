// Exact 62.0s timeline, subtitle cues, act boundaries, and audio beat peaks.
import { pulse } from './math.js';

export const DURATION = 62.0;
export const W = 1920;
export const H = 1080;
export const BAR_H = 92; // Cinema letterbox top & bottom bars

export const ACTS = [
  { id: 1, name: '破茧涅槃', start: 0.0, end: 8.8 },
  { id: 2, name: '逆坡破链', start: 8.8, end: 22.8 },
  { id: 3, name: '冰蓝孤城', start: 22.8, end: 29.8 },
  { id: 4, name: '红黑破阵', start: 29.8, end: 41.4 },
  { id: 5, name: '百跌破穹', start: 41.4, end: 55.2 },
  { id: 6, name: '化光无败', start: 55.2, end: 62.0 },
];

// Spoken lines precisely timed to the uploaded 61.99s MP3
export const SUBTITLES = [
  { start: 0.05, end: 4.35, text: '蜕变，才能使自己强大', accent: '蜕变' },
  { start: 4.55, end: 8.65, text: '涅槃，才能让自己重生', accent: '涅槃' },
  { start: 9.0, end: 10.2, text: '记住', accent: '记住' },
  { start: 10.35, end: 15.6, text: '今天，你做别人不愿意做的事情', accent: '不愿意做' },
  { start: 15.85, end: 22.4, text: '明天，你就能做到别人做不到的事情', accent: '做不到' },
  { start: 22.9, end: 29.5, text: '任何一个英雄，都要经历一段无人问津的时光', accent: '无人问津' },
  { start: 29.9, end: 33.7, text: '不必在意别人的看法', accent: '不必在意' },
  { start: 33.9, end: 37.9, text: '坚守自己的信念，坚持走下去', accent: '信念' },
  { start: 38.05, end: 41.2, text: '成为自己的光', accent: '自己的光' },
  { start: 41.45, end: 45.6, text: '即使跌倒一百次', accent: '一百次' },
  { start: 45.85, end: 51.4, text: '我也会再做第一百零一次', accent: '第一百零一次' },
  { start: 51.75, end: 55.1, text: '然后，站起来', accent: '站起来' },
  { start: 55.45, end: 61.75, text: '世上没有什么，能把我打败', accent: '能把我打败' },
];

// Key audio energy/impact peaks extracted from RMS flux (used for subtle rhythmic pulse & VFX)
export const IMPACT_PEAKS = [
  { t: 0.25, w: 0.6 },
  { t: 1.70, w: 0.7 },
  { t: 3.10, w: 1.0 },
  { t: 4.90, w: 0.95 },
  { t: 8.15, w: 0.65 },
  { t: 9.20, w: 0.55 },
  { t: 13.65, w: 0.75 },
  { t: 18.55, w: 0.85 },
  { t: 20.80, w: 0.85 },
  { t: 22.80, w: 0.7 },
  { t: 30.50, w: 0.65 },
  { t: 36.50, w: 1.0 },
  { t: 42.20, w: 0.7 },
  { t: 43.30, w: 0.75 },
  { t: 44.40, w: 0.8 },
  { t: 45.50, w: 0.95 },
  { t: 50.00, w: 0.95 },
  { t: 53.00, w: 1.0 },
  { t: 59.00, w: 1.0 },
];

export function getBeatEnergy(t) {
  let sum = 0;
  for (let i = 0; i < IMPACT_PEAKS.length; i++) {
    const p = IMPACT_PEAKS[i];
    if (Math.abs(t - p.t) < 1.5) {
      sum += p.w * pulse(t, p.t, 0.04, 0.26);
    }
  }
  return Math.min(1.4, sum);
}

export function getActiveSubtitle(t) {
  for (let i = 0; i < SUBTITLES.length; i++) {
    const s = SUBTITLES[i];
    if (t >= s.start && t <= s.end) {
      const fadeIn = Math.min(1, (t - s.start) / 0.22);
      const fadeOut = Math.min(1, (s.end - t) / 0.24);
      return { ...s, alpha: Math.min(fadeIn, fadeOut) };
    }
  }
  return null;
}

export function getCurrentAct(t) {
  for (let i = 0; i < ACTS.length; i++) {
    if (t >= ACTS[i].start && t < ACTS[i].end) return ACTS[i];
  }
  return ACTS[ACTS.length - 1];
}
