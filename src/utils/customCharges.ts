import type { CustomCharge, HouseConfig, RoomConfig } from "../type";

export const DEFAULT_TRASH_CHARGE_ID = "trash";
export const DEFAULT_TRASH_PRICE = 30000;

export const createDefaultCustomCharges = (
  defaultTrashFee?: number,
): CustomCharge[] => [
  {
    id: DEFAULT_TRASH_CHARGE_ID,
    name: "Tiền rác",
    defaultPrice: defaultTrashFee ?? DEFAULT_TRASH_PRICE,
  },
];

export const generateChargeId = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `charge_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
};

/**
 * Returns the house's custom charge list.
 * Existing houses without `customCharges` seamlessly fall back to the default
 * "Tiền rác" charge using their legacy `defaultTrashFee` (or 30.000 đ).
 */
export const getHouseCustomCharges = (
  houseConfig?: HouseConfig,
): CustomCharge[] => {
  if (houseConfig?.customCharges !== undefined) {
    return houseConfig.customCharges;
  }
  return createDefaultCustomCharges(houseConfig?.defaultTrashFee);
};

/**
 * Returns the room-level override for a given charge, if any.
 */
export const getRoomChargeOverride = (
  charge: CustomCharge,
  roomConfig?: RoomConfig,
): number | undefined => {
  if (roomConfig?.customCharges && charge.id in roomConfig.customCharges) {
    return roomConfig.customCharges[charge.id];
  }
  if (
    charge.id === DEFAULT_TRASH_CHARGE_ID &&
    roomConfig?.trashFee !== undefined
  ) {
    return roomConfig.trashFee;
  }
  return undefined;
};

/**
 * Resolves the effective charge amount for a room, falling back to the
 * house default (or 0 if unset).
 */
export const resolveChargeAmount = (
  charge: CustomCharge,
  roomConfig?: RoomConfig,
): number => {
  const override = getRoomChargeOverride(charge, roomConfig);
  if (override !== undefined) {
    return override;
  }
  return charge.defaultPrice ?? 0;
};
