export interface Hours {
  awakeStart: string; // "HH:MM"
  awakeEnd: string;
  works: boolean;
  workStart: string;
  workEnd: string;
}

/** A city on the board, with the people who live there. Times and hours belong to the city. */
export interface Place extends Hours {
  id: string;
  city: string;
  country: string;
  timeZone: string;
  emoji: string;
  color: string;
  label: string; // optional, e.g. "Family" — empty string when unset
  people: string[];
}

export interface Settings {
  myName: string;
  homeCity: string;
  homeZone: string;
  myHours: Hours;
  use24h: boolean;
  theme: 'auto' | 'light' | 'dark';
}

export interface AppData {
  version: 2;
  settings: Settings;
  places: Place[];
}

/** v1 (Close By) shape — still read for migration and old share links. */
export interface LegacyPerson extends Hours {
  id?: string;
  name: string;
  emoji?: string;
  color?: string;
  city: string;
  timeZone: string;
}

export type Status = 'asleep' | 'waking' | 'working' | 'free' | 'winding';
