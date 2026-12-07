import {labTile} from './lab-identity.mjs';
import {controls,evaluate} from './models.mjs';

export const chapterNumber=lab=>Number(lab.lesson.split('-')[0]);

export function experimentArtwork(lab) {
  const state=evaluate(lab.id,controls[lab.id].map(control=>control[4]));
  const tile=labTile(lab.id,state?.kind??lab.id);
  if (!tile.includes('data-lab-symbol="steps"')) return tile;
  const topics=globalThis.QabasCurriculumIcons;
  return globalThis.QabasIcons.tile(topics.lesson(lab.path,lab.lesson)||topics.chapter(lab.path,chapterNumber(lab))||'lab');
}
