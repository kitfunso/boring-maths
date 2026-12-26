/**
 * Conference Room Calculator - Calculation Logic
 */

import type {
  ConferenceRoomInputs,
  ConferenceRoomResult,
  CapacityResult,
  SetupRequirement,
  SeatingStyle,
} from './types';
import { SQFT_PER_PERSON, STYLE_BEST_FOR, STYLE_DESCRIPTIONS } from './types';

// n items of size s with gap g between them need n*s + (n-1)*g of span
function fitCount(span: number, size: number, gap: number): number {
  return Math.max(0, Math.floor((span + gap) / (size + gap)));
}

const CLASSROOM_TABLE = { length: 6, gap: 1, seats: 2, rowDepth: 5 };
// 60 inch rounds, 5ft between table edges
const BANQUET_TABLE = { diameter: 5, gap: 5, seats: 8 };
const PERIMETER_TABLE = { length: 6, seats: 2 }; // outside seats only
const BOARDROOM_TABLE = { maxLength: 20, seatWidth: 2.5 };

/** Tables in one classroom row. A room too narrow for a table each side of the aisle gets one block. */
function classroomTablesPerRow(
  effectiveWidth: number,
  aisleWidth: number,
  wallClearance: number
): number {
  const { length, gap } = CLASSROOM_TABLE;
  const perSide = fitCount((effectiveWidth - aisleWidth) / 2, length, gap);
  if (perSide > 0) return perSide * 2;
  // The wall clearance is already part of the aisle beside a single block
  return fitCount(effectiveWidth - Math.max(0, aisleWidth - wallClearance), length, gap);
}

function boardroomTableLength(effectiveWidth: number, seatingLength: number): number {
  const longSide = Math.max(effectiveWidth, seatingLength);
  return Math.max(0, Math.min(longSide - 4, BOARDROOM_TABLE.maxLength));
}

/** Seats the tables physically hold, so a count never exceeds what fits; Infinity where area alone sizes the room. */
function gridSeats(
  style: SeatingStyle,
  effectiveWidth: number,
  seatingLength: number,
  aisleWidth: number,
  wallClearance: number
): number {
  const alongWidth = Math.floor(effectiveWidth / PERIMETER_TABLE.length);
  const alongLength = Math.floor(seatingLength / PERIMETER_TABLE.length);
  switch (style) {
    case 'classroom': {
      const rows = Math.floor(seatingLength / CLASSROOM_TABLE.rowDepth);
      const perRow = classroomTablesPerRow(effectiveWidth, aisleWidth, wallClearance);
      return rows * perRow * CLASSROOM_TABLE.seats;
    }
    case 'banquet': {
      const across = fitCount(effectiveWidth, BANQUET_TABLE.diameter, BANQUET_TABLE.gap);
      const deep = fitCount(seatingLength, BANQUET_TABLE.diameter, BANQUET_TABLE.gap);
      return across * deep * BANQUET_TABLE.seats;
    }
    case 'u_shape':
      return (alongWidth + 2 * alongLength) * PERIMETER_TABLE.seats;
    case 'hollow_square':
      return 2 * (alongWidth + alongLength) * PERIMETER_TABLE.seats;
    case 'boardroom': {
      const length = boardroomTableLength(effectiveWidth, seatingLength);
      // Both long sides, and one seat at each end
      return length > 0 ? Math.floor(length / BOARDROOM_TABLE.seatWidth) * 2 + 2 : 0;
    }
    default:
      return Infinity;
  }
}

export function calculateConferenceRoom(inputs: ConferenceRoomInputs): ConferenceRoomResult {
  const {
    roomLength,
    roomWidth,
    seatingStyle,
    aisleWidth,
    wallClearance,
    stageOrPresenterArea,
    stageDepth,
    includeProjectorScreen,
    includeWhiteboard,
    includePodium,
    includeBreakoutTables,
    breakoutTableCount,
    adaAccessible,
  } = inputs;

  // Calculate total and usable square footage
  const totalSqFt = Math.max(0, roomLength) * Math.max(0, roomWidth);

  // Subtract clearances
  const effectiveLength = Math.max(0, roomLength - 2 * wallClearance);
  const effectiveWidth = Math.max(0, roomWidth - 2 * wallClearance);

  // Subtract stage/presenter area if applicable
  const presentationDepth = stageOrPresenterArea ? stageDepth : 0;
  const seatingLength = Math.max(0, effectiveLength - presentationDepth);

  // Calculate usable area for seating
  let usableSqFt = seatingLength * effectiveWidth;

  // Subtract center aisle for theater/classroom
  if (seatingStyle === 'theater' || seatingStyle === 'classroom') {
    usableSqFt -= aisleWidth * seatingLength;
  }

  // Subtract breakout table area
  if (includeBreakoutTables) {
    usableSqFt -= breakoutTableCount * 36; // ~36 sqft per breakout table
  }

  // Our own 5% allowance for wheelchair spaces; the ADA counts spaces by seats, not floor area
  usableSqFt = Math.max(0, usableSqFt);
  if (adaAccessible) {
    usableSqFt *= 0.95;
  }

  // Calculate capacity for primary style
  const sqFtPerPerson = SQFT_PER_PERSON[seatingStyle];
  const primaryCapacity = Math.min(
    Math.floor(usableSqFt / sqFtPerPerson),
    gridSeats(seatingStyle, effectiveWidth, seatingLength, aisleWidth, wallClearance)
  );

  // Calculate capacities for all styles
  const capacitiesByStyle: CapacityResult[] = (Object.keys(SQFT_PER_PERSON) as SeatingStyle[]).map(
    (style) => {
      let styleUsableSqFt = seatingLength * effectiveWidth;

      // Adjust for style-specific requirements
      if (style === 'theater' || style === 'classroom') {
        styleUsableSqFt -= aisleWidth * seatingLength;
      }

      styleUsableSqFt = Math.max(0, styleUsableSqFt);
      if (adaAccessible) {
        styleUsableSqFt *= 0.95;
      }

      const capacity = Math.min(
        Math.floor(styleUsableSqFt / SQFT_PER_PERSON[style]),
        gridSeats(style, effectiveWidth, seatingLength, aisleWidth, wallClearance)
      );

      return {
        style: style.replace('_', '-').charAt(0).toUpperCase() + style.replace('_', '-').slice(1),
        capacity: Math.max(0, capacity),
        sqFtPerPerson: SQFT_PER_PERSON[style],
        notes: STYLE_DESCRIPTIONS[style],
      };
    }
  );

  // Sort by capacity descending
  capacitiesByStyle.sort((a, b) => b.capacity - a.capacity);

  // Calculate layout dimensions for primary style
  let layoutInfo: ConferenceRoomResult['layoutInfo'];

  if (seatingStyle === 'theater') {
    const seatsPerRow = Math.floor((effectiveWidth - aisleWidth) / 2); // chairs ~2ft wide
    const rows = Math.floor(seatingLength / 3); // 3ft row spacing
    layoutInfo = {
      rows,
      seatsPerRow: seatsPerRow * 2, // both sides of aisle
      rowSpacing: 3,
    };
  } else if (seatingStyle === 'classroom') {
    layoutInfo = {
      rows: Math.floor(seatingLength / CLASSROOM_TABLE.rowDepth),
      seatsPerRow:
        classroomTablesPerRow(effectiveWidth, aisleWidth, wallClearance) * CLASSROOM_TABLE.seats,
      rowSpacing: CLASSROOM_TABLE.rowDepth,
      tableCount: Math.ceil(primaryCapacity / CLASSROOM_TABLE.seats),
    };
  } else if (seatingStyle === 'banquet') {
    const { diameter, gap, seats } = BANQUET_TABLE;
    layoutInfo = {
      rows: fitCount(seatingLength, diameter, gap),
      seatsPerRow: fitCount(effectiveWidth, diameter, gap) * seats,
      rowSpacing: diameter + gap,
      tableCount: Math.ceil(primaryCapacity / seats),
    };
  } else if (seatingStyle === 'u_shape' || seatingStyle === 'hollow_square') {
    layoutInfo = {
      rows: 1,
      seatsPerRow: primaryCapacity,
      rowSpacing: 0,
      tableCount: Math.ceil(primaryCapacity / PERIMETER_TABLE.seats),
    };
  } else if (seatingStyle === 'boardroom') {
    layoutInfo = {
      rows: 1,
      seatsPerRow: primaryCapacity,
      rowSpacing: 0,
      tableCount: primaryCapacity > 0 ? 1 : 0,
    };
  } else {
    // Cocktail
    layoutInfo = {
      rows: 0,
      seatsPerRow: 0,
      rowSpacing: 0,
      tableCount: Math.ceil(primaryCapacity / 4), // 4 standing per high-top
    };
  }

  // Build materials list
  const materials: SetupRequirement[] = [];

  if (seatingStyle === 'theater') {
    materials.push({
      item: 'Chairs',
      quantity: primaryCapacity,
      unit: 'chairs',
      notes: 'Stackable chairs recommended',
    });
  } else if (seatingStyle === 'classroom') {
    materials.push({
      item: '6ft Rectangular Tables',
      quantity: layoutInfo.tableCount || Math.ceil(primaryCapacity / 2),
      unit: 'tables',
      notes: '2 seats per table',
    });
    materials.push({
      item: 'Chairs',
      quantity: primaryCapacity,
      unit: 'chairs',
      notes: 'One per attendee',
    });
  } else if (seatingStyle === 'banquet') {
    materials.push({
      item: '60" Round Tables',
      quantity: layoutInfo.tableCount || Math.ceil(primaryCapacity / 8),
      unit: 'tables',
      notes: '8-10 seats per table',
    });
    materials.push({
      item: 'Chairs',
      quantity: primaryCapacity,
      unit: 'chairs',
      notes: 'Banquet chairs',
    });
  } else if (seatingStyle === 'u_shape' || seatingStyle === 'hollow_square') {
    materials.push({
      item: '6ft Rectangular Tables',
      quantity: layoutInfo.tableCount || Math.ceil(primaryCapacity / 2),
      unit: 'tables',
      notes: 'For perimeter setup',
    });
    materials.push({
      item: 'Chairs',
      quantity: primaryCapacity,
      unit: 'chairs',
      notes: 'Outside seating only',
    });
  } else if (seatingStyle === 'boardroom') {
    materials.push({
      item: 'Conference Table',
      quantity: layoutInfo.tableCount ?? 0,
      unit: 'table',
      notes: `${boardroomTableLength(effectiveWidth, seatingLength)}ft x ${Math.min(5, Math.round(Math.min(effectiveWidth, seatingLength) * 0.4))}ft`,
    });
    materials.push({
      item: 'Executive Chairs',
      quantity: primaryCapacity,
      unit: 'chairs',
      notes: 'High-back rolling chairs',
    });
  } else {
    // Cocktail
    materials.push({
      item: 'High-Top Tables',
      quantity: layoutInfo.tableCount || Math.floor(primaryCapacity / 4),
      unit: 'tables',
      notes: '4 standing per table',
    });
  }

  // Add equipment
  if (includeProjectorScreen) {
    materials.push({
      item: 'Projector Screen',
      quantity: 1,
      unit: 'screen',
      notes: `${roomWidth > 25 ? '120"' : '100"'} diagonal recommended`,
    });
    materials.push({
      item: 'Projector',
      quantity: 1,
      unit: 'unit',
      notes: `${roomLength > 30 ? '5000+' : '3000+'} lumens`,
    });
  }

  if (includeWhiteboard) {
    materials.push({
      item: 'Whiteboard',
      quantity: roomWidth > 25 ? 2 : 1,
      unit: 'board(s)',
      notes: '4ft x 6ft recommended',
    });
  }

  if (includePodium) {
    materials.push({
      item: 'Podium/Lectern',
      quantity: 1,
      unit: 'podium',
      notes: 'With microphone mount',
    });
  }

  if (includeBreakoutTables) {
    materials.push({
      item: 'Breakout Tables',
      quantity: breakoutTableCount,
      unit: 'tables',
      notes: 'For small group work',
    });
  }

  // Tips
  const tips: string[] = [];

  tips.push(
    'This is what fits. The legal limit can be lower: ask the venue for its fire code number'
  );
  // Near the top, because the page shows only four tips
  if (seatingStyle === 'theater' && primaryCapacity > 100) {
    tips.push('Consider a second aisle for rooms over 100 theater-style');
  }
  tips.push('Allow 18-24" of table space per person for comfortable seating');
  tips.push('Main aisles should be at least 4ft wide for safety and flow');

  if (adaAccessible) {
    tips.push('Reserve front row seats for wheelchair users with clear sightlines');
    tips.push('Ensure aisles are at least 36" wide for wheelchair access');
  }

  tips.push('Test audiovisual equipment before the event');
  tips.push('Have a backup plan if technology fails');

  return {
    totalSqFt,
    usableSqFt: Math.round(usableSqFt),
    primaryCapacity: Math.max(0, primaryCapacity),
    primaryStyle:
      seatingStyle.replace('_', '-').charAt(0).toUpperCase() +
      seatingStyle.replace('_', '-').slice(1),
    capacitiesByStyle,
    setupNotes: STYLE_BEST_FOR[seatingStyle],
    materials,
    layoutInfo,
    tips,
  };
}
