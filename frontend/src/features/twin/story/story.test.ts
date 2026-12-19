import { beforeEach, describe, expect, it } from 'vitest';
import { SIMULATED_SCENE } from '../mock/simulatedScene';
import { actions, createStore, type Store } from '../state/store';
import { pointAlong, routeAlongStreets } from './StoryActors';
import {
  resolveStoryCast,
  setStoryProgress,
  story,
  STORY_CHAPTERS,
  STORY_LAST,
  STORY_STEPS,
  STORY_TOTAL_MS,
  stepDuration,
  stepIndex,
  stepIndexForProgress,
  stepReached,
} from './story';

let store: Store;
beforeEach(() => {
  store = createStore();
  actions.setScene(SIMULATED_SCENE, 'simulated', 0, store);
});

describe('resolveStoryCast', () => {
  it('follows the incident that a task links to a facility', () => {
    const cast = resolveStoryCast(SIMULATED_SCENE)!;
    expect(cast.incident.id).toBe('incident-3');
    expect(cast.facility.id).toBe('facility-1');
    expect(cast.task?.id).toBe('task-1');
    expect(cast.straightLineMetres).toBeGreaterThan(500);
  });

  it('falls back to an eligible facility when no task links them', () => {
    const cast = resolveStoryCast({ ...SIMULATED_SCENE, tasks: [] })!;
    expect(cast.incident.id).toBe('incident-1');
    expect(cast.facility.acceptedCategories).toContain('concreteRubble');
    expect(cast.task).toBeNull();
  });

  it('returns null when the scene cannot tell the story', () => {
    expect(resolveStoryCast({ ...SIMULATED_SCENE, facilities: [], tasks: [] })).toBeNull();
    expect(resolveStoryCast({ ...SIMULATED_SCENE, incidents: [], tasks: [] })).toBeNull();
  });
});

describe('story controls', () => {
  it('plays, advances, pauses and resets', () => {
    story.start(store);
    expect(store.getState().story).toEqual({ active: true, step: 0, playing: true, speed: 1 });
    expect(store.getState().cameraMode).toBe('story');
    story.next(store);
    expect(store.getState().story.step).toBe(1);
    story.pause(store);
    expect(store.getState().story.playing).toBe(false);
    story.tick(store); // paused: no change
    expect(store.getState().story.step).toBe(1);
    story.reset(store);
    expect(store.getState().story).toEqual({ active: true, step: 0, playing: false, speed: 1 });
  });

  it('stops playback at the final step', () => {
    story.start(store);
    for (let i = 0; i < 40; i++) story.tick(store);
    expect(store.getState().story).toEqual({ active: true, step: STORY_LAST, playing: false, speed: 1 });
  });

  it('exits back to the overview camera', () => {
    story.start(store);
    story.exit(store);
    expect(store.getState().story.active).toBe(false);
    expect(store.getState().cameraCommand).toMatchObject({ type: 'view', view: 'overview' });
  });

  it('maps host scroll progress deterministically and reversibly', () => {
    expect(stepIndexForProgress(0)).toBe(0);
    expect(stepIndexForProgress(0.5)).toBe(Math.floor(STORY_STEPS.length / 2));
    expect(stepIndexForProgress(1)).toBe(STORY_LAST);
    setStoryProgress(0.9, store);
    expect(store.getState().story).toMatchObject({ step: Math.floor(0.9 * STORY_STEPS.length), playing: false });
    setStoryProgress(0.02, store);
    expect(store.getState().story.step).toBe(0);
  });

  it('knows which beats have been reached', () => {
    const review = stepIndex('review');
    expect(stepReached(review, 'review')).toBe(true);
    expect(stepReached(review, 'classify')).toBe(true);
    expect(stepReached(review, 'match')).toBe(false);
  });

  it('jumps to a step and keeps the play state', () => {
    story.start(store);
    story.goTo(stepIndex('process'), store);
    expect(store.getState().story).toMatchObject({ step: stepIndex('process'), playing: true });
    expect(store.getState().cameraCommand).toMatchObject({ type: 'story', step: stepIndex('process') });
    story.goTo(99, store);
    expect(store.getState().story.step).toBe(STORY_LAST);
  });

  it('changes speed without moving, and keeps it across steps and exit', () => {
    story.start(store);
    story.setSpeed(2, store);
    expect(store.getState().story).toMatchObject({ step: 0, speed: 2 });
    story.next(store);
    expect(store.getState().story.speed).toBe(2);
    story.exit(store);
    expect(store.getState().story.speed).toBe(2);
    expect(stepDuration(0, 2)).toBe(Math.round(STORY_STEPS[0]!.ms / 2));
  });
});

describe('story outline', () => {
  it('runs the workflow in order across four chapters', () => {
    const order = ['city', 'air', 'appear', 'report', 'classify', 'review', 'suppress', 'match', 'dispatch', 'transport', 'arrive', 'process', 'outcome', 'measure'];
    expect(STORY_STEPS.map((s) => s.key)).toEqual(order);
    expect(STORY_CHAPTERS).toHaveLength(4);
    // Chapters are contiguous: once a chapter ends it never comes back.
    const seen: string[] = [];
    for (const s of STORY_STEPS) if (seen[seen.length - 1] !== s.chapter) seen.push(s.chapter);
    expect(seen).toEqual(STORY_CHAPTERS.map((c) => c.key));
  });

  it('is a longer tour: well over a minute at 1×', () => {
    expect(STORY_TOTAL_MS).toBeGreaterThan(75_000);
    expect(STORY_STEPS.every((s) => s.ms >= 4000)).toBe(true);
  });

  it('labels simulated equipment beats as simulated', () => {
    for (const key of ['suppress'] as const) {
      expect(STORY_STEPS[stepIndex(key)]!.detail).toMatch(/Simulated/);
    }
  });
});

describe('story route', () => {
  const roads = [
    { axis: 'z' as const, at: 0, width: 3, from: -100, to: 100, major: true },
    { axis: 'x' as const, at: 10, width: 2, from: -100, to: 100, major: false },
    { axis: 'x' as const, at: -40, width: 2, from: -100, to: 100, major: false },
  ];

  it('follows streets between the endpoints', () => {
    const path = routeAlongStreets({ x: -20, z: 12 }, { x: 5, z: -38 }, roads);
    expect(path[0]).toEqual({ x: -20, z: 12 });
    expect(path[path.length - 1]).toEqual({ x: 5, z: -38 });
    expect(path[1]).toEqual({ x: -20, z: 10 }); // snaps to the nearest east–west road
    expect(path[2]).toEqual({ x: 0, z: 10 }); // then the north–south road
  });

  it('interpolates along the polyline', () => {
    const path = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 10 }];
    expect(pointAlong(path, 0).p).toEqual({ x: 0, z: 0 });
    expect(pointAlong(path, 0.5).p).toEqual({ x: 10, z: 0 });
    expect(pointAlong(path, 1).p).toEqual({ x: 10, z: 10 });
  });
});
