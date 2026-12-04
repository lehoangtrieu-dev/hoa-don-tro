import { useRef } from "react";
import { Button, Table, TextArea } from "@heroui/react";
import { CircleCheck, CircleCheckFill } from "@gravity-ui/icons";
import { ShareButton } from "./ShareButton";
import { EditModal } from "./EditModal";
import type { RentalData, RoomConfig } from "../type";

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
  const trashFee =
    roomConfig?.trashFee ?? houseConfig?.defaultTrashFee ?? 30000;

  const electricityCost = electricityUsage * electricityRate;
  const waterCost = isWaterByPerson
    ? peopleCount * waterRate
    : waterUsage * waterRate;

  const totalCost = electricityCost + waterCost + roomPrice + trashFee;

  const isPaid = !!currentRecord?.paid;
  const roomKey = `${house}-${room}-${month}`;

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
              <Table.Row>
                <Table.Cell>
                  <input
                    key={`${roomKey}-elec-label`}
                    defaultValue="Số điện"
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-elec-new-${currentElectricity}`}
                    defaultValue={formatNumber(currentElectricity)}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-elec-old-${previousElectricity}`}
                    defaultValue={formatNumber(previousElectricity)}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-elec-usage-${electricityUsage}`}
                    defaultValue={formatNumber(electricityUsage)}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-elec-cost-${electricityCost}`}
                    defaultValue={formatVND(electricityCost)}
                    className={cellInputClass}
                  />
                </Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell>
                  <input
                    key={`${roomKey}-water-label-${isWaterByPerson}`}
                    defaultValue={isWaterByPerson ? "Tiền nước" : "Số nước"}
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-water-new-${isWaterByPerson}-${currentWater}`}
                    defaultValue={
                      isWaterByPerson ? "-" : formatNumber(currentWater)
                    }
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-water-old-${isWaterByPerson}-${previousWater}`}
                    defaultValue={
                      isWaterByPerson ? "-" : formatNumber(previousWater)
                    }
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-water-usage-${isWaterByPerson}-${peopleCount}-${waterUsage}`}
                    defaultValue={
                      isWaterByPerson
                        ? `${formatNumber(peopleCount)} người`
                        : formatNumber(waterUsage)
                    }
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-water-cost-${waterCost}`}
                    defaultValue={formatVND(waterCost)}
                    className={cellInputClass}
                  />
                </Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell>
                  <input
                    key={`${roomKey}-trash-label`}
                    defaultValue="Tiền rác"
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-trash-c2`}
                    defaultValue=""
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-trash-c3`}
                    defaultValue=""
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-trash-c4`}
                    defaultValue=""
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-trash-cost-${trashFee}`}
                    defaultValue={formatVND(trashFee)}
                    className={cellInputClass}
                  />
                </Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell>
                  <input
                    key={`${roomKey}-room-label`}
                    defaultValue="Tiền phòng"
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-room-c2`}
                    defaultValue=""
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-room-c3`}
                    defaultValue=""
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-room-c4`}
                    defaultValue=""
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-room-cost-${roomPrice}`}
                    defaultValue={formatVND(roomPrice)}
                    className={cellInputClass}
                  />
                </Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell className="font-bold">
                  <input
                    key={`${roomKey}-total-label`}
                    defaultValue="Tổng cộng"
                    className={`${cellInputClass} font-bold`}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-total-c2`}
                    defaultValue=""
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-total-c3`}
                    defaultValue=""
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell>
                  <input
                    key={`${roomKey}-total-c4`}
                    defaultValue=""
                    className={cellInputClass}
                  />
                </Table.Cell>
                <Table.Cell className="font-bold text-primary">
                  <input
                    key={`${roomKey}-total-cost-${totalCost}`}
                    defaultValue={formatVND(totalCost)}
                    className={`${cellInputClass} font-bold text-primary`}
                  />
                </Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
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
          key={`${room}-${roomConfig?.peopleCount ?? ""}`}
          config={roomConfig}
          houseConfig={houseConfig}
          onSave={updateRoomConfig}
        />
      </div>
    </>
  );
};
