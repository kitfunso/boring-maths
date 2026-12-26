/**
 * Event Seating Calculator - Type Definitions
 *
 * Calculate table and room requirements for events.
 */

export type TableShape = 'round' | 'rectangular' | 'square' | 'cocktail';

export interface EventSeatingInputs {
  guestCount: number;
  tableShape: TableShape;
  tableSize: number; // diameter for round, length for rectangular (feet)

  // Space requirements
  danceFloorPercent: number; // share of guests dancing at once
  includeDJSpace: boolean;
  includeBuffetArea: boolean;
  includeHeadTable: boolean;
  headTableGuests: number;

  // Spacing
  chairSpacing: number; // inches between chairs
  tableSpacing: number; // feet between tables
  aisleWidth: number; // feet
}

export interface TableConfig {
  type: string;
  seatsPerTable: number;
  tablesNeeded: number;
  totalSeats: number;
  tableFootprint: number; // sq ft per table including chairs
}

export interface SpaceRequirement {
  area: string;
  sqFt: number;
  dimensions: string;
  notes: string;
}

export interface EventSeatingResult {
  // Table counts
  tablesNeeded: number;
  seatsPerTable: number;
  totalSeats: number;
  extraSeats: number;

  // Room requirements
  totalRoomSqFt: number;
  minimumRoomLength: number;
  minimumRoomWidth: number;

  // Space breakdown
  seatingAreaSqFt: number;
  danceFloorSqFt: number;
  djAreaSqFt: number;
  buffetAreaSqFt: number;
  aislesSqFt: number;

  // Detailed breakdown
  spaceRequirements: SpaceRequirement[];
  tableConfig: TableConfig;

  // Layout suggestions
  layoutSuggestions: string[];

  // Tips
  tips: string[];
}

// Seats per table by shape and size. Rental firms list 8-10 at a 60 inch round and 10-12 at a
// 72 inch round; the 7ft figure follows the same 24 inches of edge per guest.
export const SEATS_BY_TABLE: Record<TableShape, Record<number, number>> = {
  round: {
    4: 4, // 4ft round = 4 seats
    5: 8, // 5ft round = 8 seats
    6: 10, // 6ft round = 10 seats
    7: 11, // 7ft round = 11 seats
    8: 12, // 8ft round = 12 seats
  },
  rectangular: {
    6: 6, // 6ft table = 6 seats
    8: 8, // 8ft table = 8 seats
    10: 10, // 10ft table = 10 seats
    12: 12, // 12ft table = 12 seats
  },
  square: {
    3: 4, // 3ft square = 4 seats
    4: 8, // 4ft square = 8 seats (2 per side)
  },
  cocktail: {
    2: 4, // 2ft cocktail = 4 standing
    3: 6, // 3ft cocktail = 6 standing
  },
};

// Floor space for each person dancing. Rental guides give 3 to 5 sq ft.
export const SQFT_PER_DANCER = 4.5;

export function getDefaultInputs(): EventSeatingInputs {
  return {
    guestCount: 100,
    tableShape: 'round',
    tableSize: 6,
    danceFloorPercent: 35,
    includeDJSpace: true,
    includeBuffetArea: true,
    includeHeadTable: true,
    headTableGuests: 8,
    chairSpacing: 24,
    tableSpacing: 6,
    aisleWidth: 4,
  };
}

export const DEFAULT_INPUTS: EventSeatingInputs = getDefaultInputs();
