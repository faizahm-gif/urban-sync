import { describe, expect, it } from 'vitest';
import { isInsideStudyArea, straightLineMetres, STUDY_ORIGIN, toGeo, toScene } from './projection';

describe('projection', () => {
  it('maps the origin to (0, 0)', () => {
    const p = toScene(STUDY_ORIGIN);
    expect(p.x).toBeCloseTo(0);
    expect(p.z).toBeCloseTo(0);
  });

  it('uses 10 m per unit, north = −z and east = +x', () => {
    const north = toScene({ latitude: STUDY_ORIGIN.latitude + 100 / 110_574, longitude: STUDY_ORIGIN.longitude });
    expect(north.z).toBeCloseTo(-10, 3);
    const east = toScene({ latitude: STUDY_ORIGIN.latitude, longitude: STUDY_ORIGIN.longitude + 0.001 });
    expect(east.x).toBeGreaterThan(10);
    expect(east.x).toBeLessThan(11); // cos(17.5°) shrinks longitude degrees
  });

  it('round-trips scene ↔ geo', () => {
    const g = { latitude: 17.524, longitude: 78.452 };
    const back = toGeo(toScene(g));
    expect(back.latitude).toBeCloseTo(g.latitude, 9);
    expect(back.longitude).toBeCloseTo(g.longitude, 9);
  });

  it('flags records outside the rendered study area', () => {
    expect(isInsideStudyArea({ latitude: 17.5175, longitude: 78.449 })).toBe(true);
    // Fathullaguda plant from the seed data is ~20 km away.
    expect(isInsideStudyArea({ latitude: 17.379, longitude: 78.586 })).toBe(false);
  });

  it('reports straight-line distance in metres', () => {
    expect(straightLineMetres({ x: 0, z: 0 }, { x: 3, z: 4 })).toBe(50);
  });
});
