/**
 * Time Zone Converter - Type Definitions
 */

export interface TimeZoneConverterInputs {
  hours: number;
  minutes: number;
  fromZone: string;
  toZone: string;
  date: string; // YYYY-MM-DD in the source zone; empty means today
}

export interface TimeZoneResult {
  convertedTime: string; // "HH:MM"
  convertedHours: number;
  convertedMinutes: number;
  offsetDiff: number; // hours difference
  dayShift: number; // -2 to 2
  fromAbbrev: string;
  toAbbrev: string;
}

export interface TimeZoneInfo {
  id: string;
  label: string;
  offset: number; // hours from UTC in standard time
  abbrev: string;
  zone: string; // IANA name, which knows the summer time dates
  summerAbbrev?: string;
}

export const TIME_ZONES: TimeZoneInfo[] = [
  { id: 'UTC-12', label: 'Baker Island (UTC-12)', offset: -12, abbrev: 'AoE', zone: 'Etc/GMT+12' },
  {
    id: 'UTC-11',
    label: 'American Samoa (UTC-11)',
    offset: -11,
    abbrev: 'SST',
    zone: 'Pacific/Pago_Pago',
  },
  { id: 'UTC-10', label: 'Hawaii (UTC-10)', offset: -10, abbrev: 'HST', zone: 'Pacific/Honolulu' },
  {
    id: 'UTC-9',
    label: 'Alaska (UTC-9)',
    offset: -9,
    abbrev: 'AKST',
    zone: 'America/Anchorage',
    summerAbbrev: 'AKDT',
  },
  {
    id: 'UTC-8',
    label: 'Los Angeles / PST (UTC-8)',
    offset: -8,
    abbrev: 'PST',
    zone: 'America/Los_Angeles',
    summerAbbrev: 'PDT',
  },
  {
    id: 'UTC-7',
    label: 'Denver / MST (UTC-7)',
    offset: -7,
    abbrev: 'MST',
    zone: 'America/Denver',
    summerAbbrev: 'MDT',
  },
  {
    id: 'UTC-6',
    label: 'Chicago / CST (UTC-6)',
    offset: -6,
    abbrev: 'CST',
    zone: 'America/Chicago',
    summerAbbrev: 'CDT',
  },
  {
    id: 'UTC-5',
    label: 'New York / EST (UTC-5)',
    offset: -5,
    abbrev: 'EST',
    zone: 'America/New_York',
    summerAbbrev: 'EDT',
  },
  {
    id: 'UTC-4',
    label: 'Atlantic / AST (UTC-4)',
    offset: -4,
    abbrev: 'AST',
    zone: 'America/Halifax',
    summerAbbrev: 'ADT',
  },
  {
    id: 'UTC-3',
    label: 'Buenos Aires / ART (UTC-3)',
    offset: -3,
    abbrev: 'ART',
    zone: 'America/Argentina/Buenos_Aires',
  },
  {
    id: 'UTC-2',
    label: 'South Georgia (UTC-2)',
    offset: -2,
    abbrev: 'GST',
    zone: 'Atlantic/South_Georgia',
  },
  {
    id: 'UTC-1',
    label: 'Azores (UTC-1)',
    offset: -1,
    abbrev: 'AZOT',
    zone: 'Atlantic/Azores',
    summerAbbrev: 'AZOST',
  },
  {
    id: 'UTC+0',
    label: 'London / GMT (UTC+0)',
    offset: 0,
    abbrev: 'GMT',
    zone: 'Europe/London',
    summerAbbrev: 'BST',
  },
  {
    id: 'UTC+1',
    label: 'Paris / CET (UTC+1)',
    offset: 1,
    abbrev: 'CET',
    zone: 'Europe/Paris',
    summerAbbrev: 'CEST',
  },
  {
    id: 'UTC+2',
    label: 'Cairo / EET (UTC+2)',
    offset: 2,
    abbrev: 'EET',
    zone: 'Africa/Cairo',
    summerAbbrev: 'EEST',
  },
  { id: 'UTC+3', label: 'Moscow / MSK (UTC+3)', offset: 3, abbrev: 'MSK', zone: 'Europe/Moscow' },
  { id: 'UTC+3.5', label: 'Tehran (UTC+3:30)', offset: 3.5, abbrev: 'IRST', zone: 'Asia/Tehran' },
  { id: 'UTC+4', label: 'Dubai / GST (UTC+4)', offset: 4, abbrev: 'GST', zone: 'Asia/Dubai' },
  { id: 'UTC+4.5', label: 'Kabul (UTC+4:30)', offset: 4.5, abbrev: 'AFT', zone: 'Asia/Kabul' },
  { id: 'UTC+5', label: 'Karachi / PKT (UTC+5)', offset: 5, abbrev: 'PKT', zone: 'Asia/Karachi' },
  {
    id: 'UTC+5.5',
    label: 'Mumbai / IST (UTC+5:30)',
    offset: 5.5,
    abbrev: 'IST',
    zone: 'Asia/Kolkata',
  },
  {
    id: 'UTC+5.75',
    label: 'Kathmandu (UTC+5:45)',
    offset: 5.75,
    abbrev: 'NPT',
    zone: 'Asia/Kathmandu',
  },
  { id: 'UTC+6', label: 'Dhaka / BST (UTC+6)', offset: 6, abbrev: 'BST', zone: 'Asia/Dhaka' },
  { id: 'UTC+7', label: 'Bangkok / ICT (UTC+7)', offset: 7, abbrev: 'ICT', zone: 'Asia/Bangkok' },
  {
    id: 'UTC+8',
    label: 'Singapore / Beijing (UTC+8)',
    offset: 8,
    abbrev: 'SGT',
    zone: 'Asia/Singapore',
  },
  { id: 'UTC+9', label: 'Tokyo / JST (UTC+9)', offset: 9, abbrev: 'JST', zone: 'Asia/Tokyo' },
  {
    id: 'UTC+9.5',
    label: 'Adelaide / ACST (UTC+9:30)',
    offset: 9.5,
    abbrev: 'ACST',
    zone: 'Australia/Adelaide',
    summerAbbrev: 'ACDT',
  },
  {
    id: 'UTC+10',
    label: 'Sydney / AEST (UTC+10)',
    offset: 10,
    abbrev: 'AEST',
    zone: 'Australia/Sydney',
    summerAbbrev: 'AEDT',
  },
  {
    id: 'UTC+11',
    label: 'Solomon Islands (UTC+11)',
    offset: 11,
    abbrev: 'SBT',
    zone: 'Pacific/Guadalcanal',
  },
  {
    id: 'UTC+12',
    label: 'Auckland / NZST (UTC+12)',
    offset: 12,
    abbrev: 'NZST',
    zone: 'Pacific/Auckland',
    summerAbbrev: 'NZDT',
  },
  { id: 'UTC+13', label: 'Tonga (UTC+13)', offset: 13, abbrev: 'TOT', zone: 'Pacific/Tongatapu' },
];

export function getDefaultInputs(): TimeZoneConverterInputs {
  return {
    hours: 9,
    minutes: 0,
    fromZone: 'UTC-5',
    toZone: 'UTC+0',
    date: '',
  };
}
