import {labTile} from './lab-identity.mjs?v=semantic-icons';

export const chapterNumber=lab=>Number(lab.lesson.split('-')[0]);

export function experimentArtwork(lab) {
  const topics=globalThis.QabasCurriculumIcons;
  const icon=topics.experiment(lab.path,lab.lesson,lab.id)||topics.lesson(lab.path,lab.lesson)||topics.chapter(lab.path,chapterNumber(lab));
  return labTile(icon||'lab');
}
