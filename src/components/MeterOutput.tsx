import { useRef, useState } from "react";
import { Button, Table, TextArea } from "@heroui/react";
import {
  CircleCheck,
  CircleCheckFill,
  ArrowRotateLeft,
} from "@gravity-ui/icons";
import { ShareButton } from "./ShareButton";
import { EditModal } from "./EditModal";
import type { RentalData, RoomConfig } from "../type";
import {
  getHouseCustomCharges,
  getRoomChargeOverride,
  resolveChargeAmount,
} from "../utils/customCharges";

const getPreviousMonth = (monthStr: string): string => {
  const [year, month] = monthStr.split("-").map(Number);
  const prevDate = new Date(year, month - 2, 1);
  const yyyy = prevDate.getFullYear();
  const mm = String(prevDate.getMonth() + 1).padStart(2, "0");
  return `${yyyy}-${mm}`;
};

const calculateUsage = (currentValue?: number, previousValue?: number) => {
  return currentValue !== undefined && previousValue !== undefined
    ? currentValue - previousValue
    : 0;
};

const formatNumber = (val?: number) =>
  val !== undefined ? val.toLocaleString("vi-VN") : "-";

const formatVND = (price: number) =>
  price.toLocaleString("vi-VN", { style: "currency", currency: "VND" });

const cellInputClass =
  "text-2xl field-sizing-content outline-0 bg-transparent min-w-full";

interface Props {
  month: string;
  data: RentalData;
  house: string;
  room: string;
  updateRoomConfig: (fields: Partial<RoomConfig>) => void;
  updateMonthPaid: (paid: boolean) => void;
}

export const MeterOutput = ({
  month,
  data,
  house,
  room,
  updateRoomConfig,
  updateMonthPaid,
}: Props) => {
  const exportRef = useRef<HTMLDivElement>(null);
  const currentRecord = data[house]?.rooms[room]?.months[month];

  const prevMonth = getPreviousMonth(month);
  const previousRecord = data[house]?.rooms[room]?.months[prevMonth];

  const previousElectricity = previousRecord?.electricity?.value;
  const currentElectricity = currentRecord?.electricity?.value;

  const previousWater = previousRecord?.water?.value;
  const currentWater = currentRecord?.water?.value;

  const electricityUsage = calculateUsage(
    currentElectricity,
    previousElectricity,
  );
  const waterUsage = calculateUsage(currentWater, previousWater);

  const houseConfig = data[house]?.config;
  const roomConfig = data[house]?.rooms[room]?.config;

  const isWaterByPerson = houseConfig?.waterBillingType === "person";
  const peopleCount = roomConfig?.peopleCount ?? 1;

  const electricityRate = houseConfig?.electricityRate ?? 3500;
  const waterRate =
    houseConfig?.waterRate ?? (isWaterByPerson ? 100000 : 28000);

  const roomPrice = roomConfig?.roomPrice ?? houseConfig?.defaultRoomPrice ?? 0;

  const customChargeItems = getHouseCustomCharges(houseConfig).map(
    (charge) => ({
      charge,
      amount: resolveChargeAmount(charge, roomConfig),
    }),
  );
  const visibleCustomCharges = customChargeItems.filter(
    (item) => item.amount > 0,
  );
  const totalCustomCharges = customChargeItems.reduce(
    (sum, item) => sum + item.amount,
    0,
  );

  const electricityCost = electricityUsage * electricityRate;
  const waterCost = isWaterByPerson
    ? peopleCount * waterRate
    : waterUsage * waterRate;

  const totalCost =
    electricityCost + waterCost + totalCustomCharges + roomPrice;

  const isPaid = !!currentRecord?.paid;
  const roomKey = `${house}-${room}-${month}`;

  const [editState, setEditState] = useState({
    scope: roomKey,
    version: 0,
    isEdited: false,
  });

  const isTableEdited = editState.scope === roomKey && editState.isEdited;
  const resetVersion = editState.scope === roomKey ? editState.version : 0;
  const inputKeyPrefix = `${roomKey}-v${resetVersion}`;

  const markTableEdited = () => {
    setEditState((prev) =>
      prev.scope === roomKey
        ? prev.isEdited
          ? prev
          : { ...prev, isEdited: true }
        : { scope: roomKey, version: 0, isEdited: true },
    );
  };

  const handleResetTable = () => {
    setEditState((prev) => ({
      scope: roomKey,
      version: prev.scope === roomKey ? prev.version + 1 : 1,
      isEdited: false,
    }));
  };

  const handleSaveRoomConfig = (fields: Partial<RoomConfig>) => {
    const nextCustom = fields.customCharges ?? {};
    const chargesChanged = getHouseCustomCharges(houseConfig).some(
      (charge) =>
        getRoomChargeOverride(charge, roomConfig) !== nextCustom[charge.id],
    );
    const hasChanged =
      fields.roomPrice !== roomConfig?.roomPrice ||
      fields.peopleCount !== roomConfig?.peopleCount ||
      chargesChanged;

    updateRoomConfig(fields);
    if (hasChanged) {
      handleResetTable();
    }
  };

  return (
    <>
      <Table className="[&_td]:text-2xl [&_th]:text-2xl [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap [&_th]:px-8 [&_td]:px-8">
        <Table.ScrollContainer ref={exportRef}>
          <Table.Content aria-label={room} className="min-w-150">
            <Table.Header>
              <Table.Column isRowHeader>
                {room} / {month}
              </Table.Column>
              <Table.Column>Mới</Table.Column>
              <Table.Column>Cũ</Table.Column>
              <Table.Column>Sử dụng</Table.Column>
              <Table.Column>Thành tiền</Table.Column>
            </Table.Header>
            <Table.Body>
              <Table.Row id="electricity">
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-elec-label`}
                    defaultValue="Số điện"
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-elec-new-${currentElectricity}`}
                    defaultValue={formatNumber(currentElectricity)}
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-elec-old-${previousElectricity}`}
                    defaultValue={formatNumber(previousElectricity)}
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-elec-usage-${electricityUsage}`}
                    defaultValue={formatNumber(electricityUsage)}
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-elec-cost-${electricityCost}`}
                    defaultValue={formatVND(electricityCost)}
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
              </Table.Row>
              <Table.Row id="water">
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-water-label-${isWaterByPerson}`}
                    defaultValue={isWaterByPerson ? "Tiền nước" : "Số nước"}
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-water-new-${isWaterByPerson}-${currentWater}`}
                    defaultValue={
                      isWaterByPerson ? "-" : formatNumber(currentWater)
                    }
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-water-old-${isWaterByPerson}-${previousWater}`}
                    defaultValue={
                      isWaterByPerson ? "-" : formatNumber(previousWater)
                    }
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-water-usage-${isWaterByPerson}-${peopleCount}-${waterUsage}`}
                    defaultValue={
                      isWaterByPerson
                        ? `${formatNumber(peopleCount)} người`
                        : formatNumber(waterUsage)
                    }
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-water-cost-${waterCost}`}
                    defaultValue={formatVND(waterCost)}
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
              </Table.Row>
              {visibleCustomCharges.map(({ charge, amount }) => (
                <Table.Row key={charge.id} id={`charge-${charge.id}`}>
                  <Table.Cell>
                    <input
                      key={`${inputKeyPrefix}-charge-${charge.id}-label-${charge.name}`}
                      defaultValue={charge.name}
                      onChange={markTableEdited}
                      className={cellInputClass}
                    />
                  </Table.Cell>
                  <Table.Cell>
                    <input
                      key={`${inputKeyPrefix}-charge-${charge.id}-c2`}
                      defaultValue=""
                      onChange={markTableEdited}
                      className={cellInputClass}
                    />
                  </Table.Cell>
                  <Table.Cell>
                    <input
                      key={`${inputKeyPrefix}-charge-${charge.id}-c3`}
                      defaultValue=""
                      onChange={markTableEdited}
                      className={cellInputClass}
                    />
                  </Table.Cell>
                  <Table.Cell>
                    <input
                      key={`${inputKeyPrefix}-charge-${charge.id}-c4`}
                      defaultValue=""
                      onChange={markTableEdited}
                      className={cellInputClass}
                    />
                  </Table.Cell>
                  <Table.Cell>
                    <input
                      key={`${inputKeyPrefix}-charge-${charge.id}-cost-${amount}`}
                      defaultValue={formatVND(amount)}
                      onChange={markTableEdited}
                      className={cellInputClass}
                    />
                  </Table.Cell>
                </Table.Row>
              ))}
              <Table.Row id="room-price">
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-room-label`}
                    defaultValue="Tiền phòng"
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-room-c2`}
                    defaultValue=""
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-room-c3`}
                    defaultValue=""
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-room-c4`}
                    defaultValue=""
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-room-cost-${roomPrice}`}
                    defaultValue={formatVND(roomPrice)}
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
              </Table.Row>
              <Table.Row id="total">
                <Table.Cell className="font-bold">
                  <input
                    key={`${inputKeyPrefix}-total-label`}
                    defaultValue="Tổng cộng"
                    onChange={markTableEdited}
                    className={`${cellInputClass} font-bold`}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-total-c2`}
                    defaultValue=""
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-total-c3`}
                    defaultValue=""
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${inputKeyPrefix}-total-c4`}
                    defaultValue=""
                    onChange={markTableEdited}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell className="font-bold text-primary">
                  <input
                    key={`${inputKeyPrefix}-total-cost-${totalCost}`}
                    defaultValue={formatVND(totalCost)}
                    onChange={markTableEdited}
                    className={`${cellInputClass} font-bold text-primary`}
                  />
                </Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      {isTableEdited && (
        <Button variant="tertiary" size="sm" onPress={handleResetTable}>
          <ArrowRotateLeft />
          Đặt lại bảng
        </Button>
      )}
      <TextArea
        aria-label="Ghi chú"
        className="w-full h-32 border-background-secondary border-5"
        placeholder="Ghi chú"
        value={roomConfig?.note ?? ""}
        onChange={(e) => updateRoomConfig({ note: e.target.value })}
      />
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          variant={isPaid ? "primary" : "danger-soft"}
          className={
            isPaid
              ? "bg-success-soft text-success-soft-foreground hover:bg-success-soft-hover"
              : ""
          }
          onPress={() => updateMonthPaid(!isPaid)}
        >
          {isPaid ? <CircleCheckFill /> : <CircleCheck />}
          <span>{isPaid ? "Đã thanh toán" : "Chưa thanh toán"}</span>
        </Button>
        <ShareButton room={room} month={month} exportRef={exportRef} />
        <EditModal
          key={`${house}-${room}`}
          config={roomConfig}
          houseConfig={houseConfig}
          onSave={handleSaveRoomConfig}
        />
      </div>
    </>
  );
};
