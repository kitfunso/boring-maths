/**
 * ConferenceRoomCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateConferenceRoom } from '../../src/components/calculators/ConferenceRoomCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/ConferenceRoomCalculator/types';

describe('ConferenceRoomCalculator', () => {
  describe('calculateConferenceRoom', () => {
    it('caps seats at what the table grid holds', () => {
      // Seating area 24 x 38 after 3ft walls and a 6ft stage; one 6ft table per 10ft side, 7 rows of 5ft
      const classroom = calculateConferenceRoom({ ...getDefaultInputs(), roomLength: 50 });
      expect(classroom.primaryCapacity).toBe(28);
      expect(classroom.layoutInfo.tableCount).toBe(14);

      // 24 x 28: 2 rounds across, 3 deep at 6ft + 4ft gaps = 48 seats; area alone would say 53
      const banquet = calculateConferenceRoom({ ...getDefaultInputs(), seatingStyle: 'banquet' });
      expect(banquet.primaryCapacity).toBe(48);
      expect(banquet.layoutInfo.tableCount).toBe(6);
      expect(banquet.capacitiesByStyle.find((c) => c.style === 'Banquet')?.capacity).toBe(48);
    });

    it('gives zero, not negative, tables for a room smaller than its clearances', () => {
      const r = calculateConferenceRoom({
        ...getDefaultInputs(),
        seatingStyle: 'cocktail',
        roomLength: 8,
        roomWidth: 8,
      });
      expect(r.primaryCapacity).toBe(0);
      expect(r.layoutInfo.tableCount).toBe(0);
      expect(r.capacitiesByStyle.every((c) => c.capacity === 0)).toBe(true);
    });

    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateConferenceRoom(inputs);

      expect(result.totalSqFt).toBe(1200);
      expect(result.usableSqFt).toBe(532);
      // Area allows 29; the classroom grid holds 5 rows x 4 seats
      expect(result.primaryCapacity).toBe(20);
      expect(result.primaryStyle).toBe('Classroom');
      expect(result.setupNotes[0]).toBe('Ideal for training and presentations');
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.roomLength = 0;

      const result = calculateConferenceRoom(inputs);

      expect(result).toBeDefined();
      expect(typeof result.totalSqFt).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.roomLength = 4000;

      const result = calculateConferenceRoom(inputs);

      expect(result).toBeDefined();
      expect(typeof result.totalSqFt).toBe('number');
      expect(isFinite(result.totalSqFt)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateConferenceRoom(inputs);
      const result2 = calculateConferenceRoom(inputs);

      expect(result1).toEqual(result2);
    });

    it('seats people classroom style in every room from 16 ft wide, and never fewer in a wider one', () => {
      let previous = 1;
      for (let roomWidth = 16; roomWidth <= 80; roomWidth++) {
        const { primaryCapacity } = calculateConferenceRoom({ ...getDefaultInputs(), roomWidth });
        expect(primaryCapacity).toBeGreaterThanOrEqual(previous);
        previous = primaryCapacity;
      }
      const small = { ...getDefaultInputs(), roomLength: 30, roomWidth: 20 };
      expect(calculateConferenceRoom(small).primaryCapacity).toBe(9);
    });

    it.each([
      ['boardroom', 40, 30, 18],
      ['boardroom', 80, 50, 18],
      ['u_shape', 60, 50, 46],
    ] as const)('seats %s in a %i x %i ft room only at its tables', (seatingStyle, l, w, seats) => {
      const r = calculateConferenceRoom({
        ...getDefaultInputs(),
        seatingStyle,
        roomLength: l,
        roomWidth: w,
      });
      expect(r.primaryCapacity).toBe(seats);
      expect(r.materials.find((m) => m.unit === 'chairs')?.quantity).toBe(seats);
    });

    it('lays out 60 inch rounds, as the materials list says', () => {
      // 25 ft of clear width: three 5 ft rounds with 5 ft between them; 6 ft rounds would be two
      const r = calculateConferenceRoom({
        ...getDefaultInputs(),
        seatingStyle: 'banquet',
        roomWidth: 31,
      });
      expect(r.materials[0].item).toBe('60" Round Tables');
      expect(r.layoutInfo.seatsPerRow).toBe(24);
    });

    it.each([
      ['boardroom', 20, 20, 6],
      ['classroom', 25, 20, 10],
      ['theater', 25, 30, 50],
    ] as const)('holds the smallest %s the FAQ names (%i x %i ft)', (seatingStyle, l, w, seats) => {
      const r = calculateConferenceRoom({
        ...getDefaultInputs(),
        seatingStyle,
        roomLength: l,
        roomWidth: w,
        stageOrPresenterArea: false,
      });
      expect(r.primaryCapacity).toBeGreaterThanOrEqual(seats);
    });

    it('warns first that the legal limit can be lower than what fits', () => {
      const r = calculateConferenceRoom({
        ...getDefaultInputs(),
        seatingStyle: 'theater',
        roomLength: 50,
        roomWidth: 40,
        wallClearance: 2,
        stageOrPresenterArea: false,
      });
      // England allows one person per sq m in a meeting room: 2,000 sq ft = 185
      expect(r.primaryCapacity).toBe(233);
      expect(r.tips[0]).toContain('legal limit can be lower');
    });

    it('says what the chosen style is good for, whatever the capacity', () => {
      const theater = { ...getDefaultInputs(), seatingStyle: 'theater' as const };
      const small = calculateConferenceRoom({ ...theater, roomLength: 25, roomWidth: 20 });
      const large = calculateConferenceRoom(theater);
      expect(small.setupNotes).toEqual(large.setupNotes);
    });

    it.each([0, 10, -20, 10000])('gives no negative size or count for a %i ft long room', (l) => {
      for (const seatingStyle of ['boardroom', 'u_shape', 'theater', 'banquet'] as const) {
        const r = calculateConferenceRoom({ ...getDefaultInputs(), seatingStyle, roomLength: l });
        expect(JSON.stringify(r)).not.toMatch(/NaN|Infinity|null|:-|"-|x -/);
      }
    });
  });
});
