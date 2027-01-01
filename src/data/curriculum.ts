import { Lesson } from '../types';
import { STAGE_A0_LESSONS } from './lessons/stageA0';
import { STAGE_A1_LESSONS } from './lessons/stageA1';
import { STAGE_A2_LESSONS } from './lessons/stageA2';
import { STAGE_B1_LESSONS } from './lessons/stageB1';
import { STAGE_B2_LESSONS } from './lessons/stageB2';

export const CURRICULUM: Lesson[] = [
  ...STAGE_A0_LESSONS,
  ...STAGE_A1_LESSONS,
  ...STAGE_A2_LESSONS,
  ...STAGE_B1_LESSONS,
  ...STAGE_B2_LESSONS,
];
