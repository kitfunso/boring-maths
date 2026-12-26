/**
 * EventSeatingCalculator Calculator - Unit Tests
 */

import { describe, it, expect } from 'vitest';
import { calculateEventSeating } from '../../src/components/calculators/EventSeatingCalculator/calculations';
import { getDefaultInputs } from '../../src/components/calculators/EventSeatingCalculator/types';

describe('EventSeatingCalculator', () => {
  describe('calculateEventSeating', () => {
    it('should calculate with default inputs', () => {
      const inputs = getDefaultInputs();

      const result = calculateEventSeating(inputs);

      // A 72 inch round seats 10-12 (help.partyrentalltd.com/how-many-people-can-sit-at-a-table)
      expect(result.tablesNeeded).toBe(10);
      expect(result.seatsPerTable).toBe(10);
      expect(result.totalSeats).toBe(108);
      expect(result.extraSeats).toBe(8);
      expect(result.totalRoomSqFt).toBe(1940);
      expect(result.minimumRoomLength).toBe(51);
      expect(result.minimumRoomWidth).toBe(39);
      expect(result.seatingAreaSqFt).toBe(1146);
    });

    it('should handle edge case: zero values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 0;

      const result = calculateEventSeating(inputs);

      expect(result).toBeDefined();
      expect(typeof result.tablesNeeded).toBe('number');
    });

    it('should handle large values', () => {
      const inputs = getDefaultInputs();
      inputs.guestCount = 10000;

      const result = calculateEventSeating(inputs);

      expect(result).toBeDefined();
      expect(typeof result.tablesNeeded).toBe('number');
      expect(isFinite(result.tablesNeeded)).toBe(true);
    });

    it('should produce consistent results', () => {
      const inputs = getDefaultInputs();

      const result1 = calculateEventSeating(inputs);
      const result2 = calculateEventSeating(inputs);

      expect(result1).toEqual(result2);
    });

    it.each([
      [5, 8, 13],
      [6, 10, 10],
    ])('seats a %ift round as the page says: %i guests', (tableSize, seats, tables) => {
      const result = calculateEventSeating({
        ...getDefaultInputs(),
        tableSize,
        includeHeadTable: false,
      });

      expect(result.seatsPerTable).toBe(seats);
      expect(result.tablesNeeded).toBe(tables);
    });

    it('sizes the dance floor for the guests who dance', () => {
      const result = calculateEventSeating({ ...getDefaultInputs(), danceFloorPercent: 35 });

      // 35 dancers x 4.5 sq ft
      expect(result.danceFloorSqFt).toBe(158);
    });

    it('gives wide aisles more room', () => {
      const narrow = calculateEventSeating({ ...getDefaultInputs(), aisleWidth: 4 });
      const wide = calculateEventSeating({ ...getDefaultInputs(), aisleWidth: 8 });

      expect(wide.aislesSqFt).toBe(2 * narrow.aislesSqFt - 1);
      expect(wide.totalRoomSqFt).toBeGreaterThan(narrow.totalRoomSqFt);
    });

    it.each([0, 10])(
      'never needs less than zero tables: %i guests, head table of 20',
      (guestCount) => {
        const result = calculateEventSeating({
          ...getDefaultInputs(),
          guestCount,
          headTableGuests: 20,
        });

        expect(result.tablesNeeded).toBe(0);
        expect(result.extraSeats).toBe(0);
        expect(JSON.stringify(result)).not.toMatch(/NaN|Infinity|null/);
      }
    );
  });
});
