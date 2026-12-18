import { SEEDED_EXERCISES } from '@/database/seeds/exercises';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ORIGINAL_IDS = [
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000004',
  '10000000-0000-4000-8000-000000000005',
  '10000000-0000-4000-8000-000000000010',
  '10000000-0000-4000-8000-000000000011',
  '10000000-0000-4000-8000-000000000012',
  '10000000-0000-4000-8000-000000000013',
  '10000000-0000-4000-8000-000000000014',
  '10000000-0000-4000-8000-000000000020',
  '10000000-0000-4000-8000-000000000021',
  '10000000-0000-4000-8000-000000000022',
  '10000000-0000-4000-8000-000000000023',
  '10000000-0000-4000-8000-000000000024',
  '10000000-0000-4000-8000-000000000030',
  '10000000-0000-4000-8000-000000000031',
  '10000000-0000-4000-8000-000000000032',
  '10000000-0000-4000-8000-000000000033',
  '10000000-0000-4000-8000-000000000040',
  '10000000-0000-4000-8000-000000000041',
  '10000000-0000-4000-8000-000000000042',
  '10000000-0000-4000-8000-000000000043',
  '10000000-0000-4000-8000-000000000044',
  '10000000-0000-4000-8000-000000000045',
  '10000000-0000-4000-8000-000000000050',
  '10000000-0000-4000-8000-000000000051',
];

const VALID_CATEGORIES = new Set([
  'Chest',
  'Back',
  'Shoulders',
  'Arms',
  'Legs',
  'Core',
  'Full Body',
]);

describe('SEEDED_EXERCISES catalog', () => {
  it('contains a comprehensive set of at least 200 exercises', () => {
    expect(SEEDED_EXERCISES.length).toBeGreaterThanOrEqual(200);
  });

  it('uses unique valid UUIDs and unique case-insensitive names', () => {
    const ids = new Set<string>();
    const names = new Set<string>();

    for (const ex of SEEDED_EXERCISES) {
      expect(ex.id).toMatch(UUID_REGEX);
      expect(ids.has(ex.id)).toBe(false);
      ids.add(ex.id);

      const normalizedName = ex.name.trim().toLowerCase();
      expect(normalizedName.length).toBeGreaterThan(0);
      expect(names.has(normalizedName)).toBe(false);
      names.add(normalizedName);

      expect(VALID_CATEGORIES.has(ex.category)).toBe(true);
      expect(ex.primaryMuscleGroup.trim().length).toBeGreaterThan(0);
      expect(ex.equipment.trim().length).toBeGreaterThan(0);
      expect(ex.instructions.trim().length).toBeGreaterThan(0);
    }
  });

  it('preserves all original 27 seeded exercise IDs', () => {
    const ids = new Set(SEEDED_EXERCISES.map((ex) => ex.id));
    for (const originalId of ORIGINAL_IDS) {
      expect(ids.has(originalId)).toBe(true);
    }
  });
});
