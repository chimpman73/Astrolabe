import { describe, it, expect } from 'vitest';
import { migrateToV2 } from '../sphereMigration';

describe('sphereMigration.migrateToV2', () => {
  it('returns V2 spheres untouched', () => {
    const v2 = {
      version: 2 as const,
      sphereName: 'Realmspace',
      currentSystemDate: 10,
      groups: [],
      celestialBodies: [],
      phenomena: [],
      constellations: [],
      mapOverlays: [],
    };
    expect(migrateToV2(v2)).toBe(v2);
  });

  it('migrates V1 objects including clouds (phenomena), groups, constellations, and overlays without crashing', () => {
    const v1 = {
      sphereName: 'Greyspace',
      campaignYear: 591,
      campaignDay: 12,
      epoch: 'CY',
      currentSystemDate: 42,
      objects: [
        { name: 'Inner Worlds', type: 'group', description: 'Group' },
        { name: 'Oerth', type: 'planet', groupName: 'Inner Worlds', distanceOrbited: 0, initialAngle: 0, sizeClass: 'E', physicalSize: 8000, sizeUnit: 'miles' },
        { name: 'Sargasso Cloud', type: 'cloud', groupName: 'Inner Worlds', distanceOrbited: 4, initialAngle: 90, arcDegrees: 45 },
        { name: 'Dragon', type: 'constellation', distanceOrbited: 8, initialAngle: 180, customShapeName: 'dragon' },
        { name: 'DM Note', type: 'note', distanceOrbited: 2, initialAngle: 30, description: 'Secret' },
      ],
    };

    const migrated = migrateToV2(v1);
    expect(migrated.version).toBe(2);
    expect(migrated.sphereName).toBe('Greyspace');
    expect(migrated.groups).toHaveLength(1);
    expect(migrated.celestialBodies).toHaveLength(1);
    expect(migrated.phenomena).toHaveLength(1);
    expect(migrated.constellations).toHaveLength(1);
    expect(migrated.mapOverlays).toHaveLength(1);

    // Group name should be resolved to the generated group ID
    const groupId = migrated.groups![0].id;
    expect(migrated.celestialBodies![0].groupId).toBe(groupId);
    expect(migrated.phenomena![0].groupId).toBe(groupId);
  });
});
