export type UtilityType = "electricity" | "water" | "bill";
export type WaterBillingType = "m3" | "person";

export type RentalData = Record<
  string, // Tên nhà
  {
    config?: HouseConfig;
    roomOrder?: string[];
    rooms: Record<string, RoomData>;
  }
>;

export interface CustomCharge {
  id: string;
  name: string;
  defaultPrice?: number;
}

export interface HouseConfig {
  defaultRoomPrice?: number;
  defaultTrashFee?: number;
  electricityRate?: number;
  waterRate?: number;
  waterBillingType?: WaterBillingType;
  autoDeleteMonths?: number | "never";
  customCharges?: CustomCharge[];
}

export interface RoomConfig {
  roomPrice?: number;
  trashFee?: number;
  peopleCount?: number;
  note?: string;
  customCharges?: Record<string, number>;
}

export interface RoomData {
  config?: RoomConfig;
  months: Record<string, MonthRecord>; // Tháng -> { electricity, water, paid }
}

export interface MonthRecord {
  electricity?: UtilityRecord;
  water?: UtilityRecord;
  paid?: boolean;
}

export interface UtilityRecord {
  value?: number;
  image?: string;
}
