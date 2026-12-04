/* How I build. Evidence lines are real: audit notes, package layout, commit messages and test output. */
export interface Step { title: string; body: string; source: string; kind: 'list' | 'log' | 'result'; lines: string[] }
export const steps: Step[] = [
  { title: 'Find the cause first', source: 'AI Shorts Studio, script pipeline audit', kind: 'list',
    body: 'When scripts from my video studio kept coming out wrong, I traced every stage and wrote down seven root causes. Five separate passes could rewrite a line after it had already been checked.',
    lines: ['Late rewrites invalidated earlier checks', 'Names in the prompt leaked into other scripts', 'Edited versions carried no validation', 'Fix: check once, on the final saved text'] },
  { title: 'Give each part one job', source: 'Live WaterPaper, package layout', kind: 'list',
    body: 'In WaterPaper the fluid engine knows nothing about Android, and the renderer knows nothing about physics. That is why the wallpaper survives when the app closes.',
    lines: ['sensors: where is down', 'simulation: where is the water', 'gl: what does it look like', 'service: should we be running at all'] },
  { title: 'Add in stages, switched off', source: 'CineForge, commit history', kind: 'log',
    body: 'The shot planner went into a pipeline that already worked. Every stage landed behind a switch, so I could stop at any commit and still make videos.',
    lines: ['stage 1: narration to visual events (additive, off by default)', 'stage 2: timed shots and keyframe motion (additive, off by default)', 'browser Three.js stage, render queue, router (additive, off by default)'] },
  { title: 'Test the rule, not the screen', source: 'Live WaterPaper, npm test', kind: 'result',
    body: 'I cannot shake a phone in an automated test. So the physics rules have their own: water moves to the low side, droplets merge back, nothing turns into NaN after a long run.',
    lines: ['tests 38', 'pass 38', 'fail 0'] },
  { title: 'Write down what failed', source: 'AI Shorts Studio, verification report, 12 Nov 2026', kind: 'result',
    body: 'My verification reports keep the failures next to the passes, with the cause if I know it and a plain “not yet found” if I do not.',
    lines: ['pass  Automated tests, 63 of 63', 'pass  Unsupported combinations refused, 4 of 4', 'fail  Hybrid C: frame capture failed, cause not yet found'] },
];
