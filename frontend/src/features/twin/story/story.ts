/**
 * Story mode — "Follow the debris".
 *
 * A deterministic walkthrough (four chapters) built from the records already in the
 * scene (the same records the console shows). It is a presentation of the
 * workflow, not a control surface: nothing here commands real equipment.
 */
import type { Facility, Incident, SceneData, Task } from '../contracts/types';
import { toScene, straightLineMetres } from '../geo/projection';
import { viewerStore, type Store } from '../state/store';

/** Chapters group the steps in the controls and progress bar. */
export const STORY_CHAPTERS = [
  { key: 'context', title: 'The problem' },
  { key: 'report', title: 'Report and verify' },
  { key: 'respond', title: 'Respond and move' },
  { key: 'recover', title: 'Recover and measure' },
] as const;
export type StoryChapterKey = (typeof STORY_CHAPTERS)[number]['key'];

interface StoryStep {
  key: string;
  chapter: StoryChapterKey;
  title: string;
  caption: string;
  /** Longer narration shown under the caption. */
  detail: string;
  /** Time on this step during playback at 1×. */
  ms: number;
}

export const STORY_STEPS = [
  {
    key: 'city',
    chapter: 'context',
    title: 'The study area',
    caption: 'A demo twin of the Jeedimetla study area in Hyderabad.',
    detail: 'Streets and buildings are approximate demo geometry. Records on top come from the app or from labelled simulated data.',
    ms: 5000,
  },
  {
    key: 'air',
    chapter: 'context',
    title: 'Dust in the air',
    caption: 'Air-quality stations and dust-risk zones show where it is worst.',
    detail: 'Each reading carries its source. Offline stations show "insufficient data", never zero.',
    ms: 6000,
  },
  {
    key: 'appear',
    chapter: 'context',
    title: 'Debris appears',
    caption: 'Construction debris is left beside a site gate.',
    detail: 'Uncovered rubble is a major local source of PM10 dust.',
    ms: 4500,
  },
  {
    key: 'report',
    chapter: 'report',
    title: 'A report arrives',
    caption: 'A resident sends a photo, time and location.',
    detail: 'The app records how the location was captured and how accurate it is.',
    ms: 5000,
  },
  {
    key: 'classify',
    chapter: 'report',
    title: 'Category suggested',
    caption: 'The image model suggests a material category.',
    detail: 'The suggestion comes with a confidence score and model version. It is advisory only.',
    ms: 5000,
  },
  {
    key: 'review',
    chapter: 'report',
    title: 'A person verifies',
    caption: 'An authorized reviewer confirms or corrects the suggestion.',
    detail: 'Only a human-reviewed classification can become a material batch.',
    ms: 5000,
  },
  {
    key: 'suppress',
    chapter: 'respond',
    title: 'Dust kept down',
    caption: 'A sprinkler damps the pile while it waits for collection.',
    detail: 'Simulated equipment. The twin never sends commands to real devices.',
    ms: 6000,
  },
  {
    key: 'match',
    chapter: 'respond',
    title: 'Facility matched',
    caption: 'An eligible recovery facility is suggested, with the reasons shown.',
    detail: 'It must accept the material category. A coordinator confirms the match.',
    ms: 5500,
  },
  {
    key: 'dispatch',
    chapter: 'respond',
    title: 'Task assigned',
    caption: 'A collection task is created and a vehicle is loaded.',
    detail: 'The task has its own status history, from assigned to verified.',
    ms: 5000,
  },
  {
    key: 'transport',
    chapter: 'respond',
    title: 'On the way',
    caption: 'The load travels to the facility.',
    detail: 'The route is illustrative. Distance is straight-line, not road distance.',
    ms: 7500,
  },
  {
    key: 'arrive',
    chapter: 'recover',
    title: 'Material received',
    caption: 'The load is checked in at the facility weighbridge.',
    detail: 'The quantity recorded here is what the impact numbers are built from.',
    ms: 5000,
  },
  {
    key: 'process',
    chapter: 'recover',
    title: 'Shredded and crushed',
    caption: 'A shredder and crusher turn concrete and brick into aggregate.',
    detail: 'Recycled aggregate can replace quarried stone in new construction.',
    ms: 7000,
  },
  {
    key: 'outcome',
    chapter: 'recover',
    title: 'Outcome recorded',
    caption: 'The final outcome closes the loop, with every step on record.',
    detail: 'Each change is stored in an append-only history, so the journey can be audited.',
    ms: 6000,
  },
  {
    key: 'measure',
    chapter: 'recover',
    title: 'Measure the impact',
    caption: 'Back to the whole area: what is open, in progress and recovered.',
    detail: 'The console tracks reports, response times and recovered material over time.',
    ms: 7000,
  },
] as const satisfies readonly StoryStep[];

export type StoryStepKey = (typeof STORY_STEPS)[number]['key'];
export const STORY_LAST = STORY_STEPS.length - 1;
export const STORY_SPEEDS = [1, 1.5, 2] as const;
export type StorySpeed = (typeof STORY_SPEEDS)[number];

/** Playback time for a step at the given speed. */
export function stepDuration(step: number, speed: number = 1): number {
  const base = STORY_STEPS[Math.min(STORY_LAST, Math.max(0, step))]!.ms;
  return Math.round(base / (speed > 0 ? speed : 1));
}

/** Total playback time at 1×. */
export const STORY_TOTAL_MS = STORY_STEPS.reduce((sum, st) => sum + st.ms, 0);

export interface StoryCast {
  incident: Incident;
  facility: Facility;
  task: Task | null;
  straightLineMetres: number;
}

/**
 * Picks the records the story follows: preferably an incident whose task links
 * it to a facility; otherwise the first placed incident and a facility that
 * accepts its category. Returns null when the scene cannot tell the story.
 */
export function resolveStoryCast(scene: SceneData): StoryCast | null {
  const facilityById = new Map(scene.facilities.map((f) => [f.id, f]));
  for (const task of scene.tasks) {
    if (!task.incidentId || !task.facilityId) continue;
    const incident = scene.incidents.find((i) => i.id === task.incidentId);
    const facility = facilityById.get(task.facilityId);
    if (incident && facility) return cast(incident, facility, task);
  }
  const incident = scene.incidents[0];
  if (!incident) return null;
  const facility =
    scene.facilities.find((f) => f.acceptedCategories.includes(incident.category)) ?? scene.facilities[0];
  if (!facility) return null;
  return cast(incident, facility, null);
}

function cast(incident: Incident, facility: Facility, task: Task | null): StoryCast {
  return {
    incident,
    facility,
    task,
    straightLineMetres: straightLineMetres(toScene(incident.location), toScene(facility.location)),
  };
}

export function stepIndexForProgress(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return Math.min(STORY_LAST, Math.floor(p * STORY_STEPS.length));
}

export function stepIndex(key: StoryStepKey): number {
  return STORY_STEPS.findIndex((s) => s.key === key);
}

/** Story steps at or after this index show the given beat. */
export function stepReached(step: number, key: StoryStepKey): boolean {
  return step >= stepIndex(key);
}

export function stepKey(step: number): StoryStepKey {
  return STORY_STEPS[Math.min(STORY_LAST, Math.max(0, step))]!.key;
}

// ---------------------------------------------------------------------------
// Where the simulated processing equipment stands. StoryActors knows the city
// layout and publishes it here so the camera can frame the "process" beat.

let plantCentre: { x: number; z: number } | null = null;
export function setStoryPlant(p: { x: number; z: number } | null) {
  plantCentre = p;
}
export function storyPlant(): { x: number; z: number } | null {
  return plantCentre;
}

// ---------------------------------------------------------------------------
// Actions

let seq = 100_000;

function goTo(step: number, playing: boolean, store: Store) {
  const clamped = Math.min(STORY_LAST, Math.max(0, step));
  const speed = store.getState().story.speed;
  store.setState({
    story: { active: true, step: clamped, playing, speed },
    cameraMode: 'story',
    cameraCommand: { seq: ++seq, type: 'story', step: clamped },
  });
}

export const story = {
  start(store: Store = viewerStore) {
    goTo(0, true, store);
  },
  play(store: Store = viewerStore) {
    const s = store.getState().story;
    if (!s.active || s.step >= STORY_LAST) goTo(0, true, store);
    else store.setState({ story: { ...s, playing: true } });
  },
  pause(store: Store = viewerStore) {
    const s = store.getState().story;
    store.setState({ story: { ...s, playing: false } });
  },
  next(store: Store = viewerStore) {
    const s = store.getState().story;
    if (s.step >= STORY_LAST) {
      store.setState({ story: { ...s, playing: false } });
      return;
    }
    goTo(s.step + 1, s.playing, store);
  },
  previous(store: Store = viewerStore) {
    const s = store.getState().story;
    goTo(s.step - 1, s.playing, store);
  },
  reset(store: Store = viewerStore) {
    goTo(0, false, store);
  },
  /** Jumps to a step (progress bar), keeping the play state. */
  goTo(step: number, store: Store = viewerStore) {
    goTo(step, store.getState().story.playing, store);
  },
  setSpeed(speed: StorySpeed, store: Store = viewerStore) {
    const s = store.getState().story;
    store.setState({ story: { ...s, speed } });
  },
  exit(store: Store = viewerStore) {
    const speed = store.getState().story.speed;
    store.setState({ story: { active: false, step: 0, playing: false, speed } });
    store.setState({ cameraMode: 'overview', cameraCommand: { seq: ++seq, type: 'view', view: 'overview' } });
  },
  /** Advances one step during playback; stops at the end. */
  tick(store: Store = viewerStore) {
    const s = store.getState().story;
    if (!s.active || !s.playing) return;
    if (s.step >= STORY_LAST) store.setState({ story: { ...s, playing: false } });
    else goTo(s.step + 1, true, store);
  },
};

/** Host-driven story (`setStory` message): deterministic, reversible, no autoplay. */
export function setStoryProgress(progress: number, store: Store = viewerStore) {
  const step = stepIndexForProgress(progress);
  const s = store.getState().story;
  if (s.active && s.step === step && !s.playing) return;
  goTo(step, false, store);
}
