import { useState } from "react";
import {
  ChevronDown,
  Pencil,
  TrashBin,
  Plus,
  Thunderbolt,
  Droplet,
  House,
  ChevronLeft,
  ChevronRight,
  Tag,
  Xmark,
} from "@gravity-ui/icons";
import { Button, Accordion, Input, Chip } from "@heroui/react";
import { PriceInputItem } from "./PriceInputItem";
import type { RentalData, HouseConfig, CustomCharge } from "../../type";
import {
  DEFAULT_TRASH_CHARGE_ID,
  createDefaultCustomCharges,
  generateChargeId,
  getHouseCustomCharges,
} from "../../utils/customCharges";

interface Props {
  data: RentalData;
  setData: React.Dispatch<React.SetStateAction<RentalData>>;
  houses: string[];
  updateHouseConfig: (houseName: string, fields: Partial<HouseConfig>) => void;
}

interface SelectedRoom {
  house: string;
  room: string;
}

interface EditingCharge {
  house: string;
  id: string;
  name: string;
}

export function RentalManagement({
  data,
  setData,
  houses,
  updateHouseConfig,
}: Props) {
  const [selectedRoom, setSelectedRoom] = useState<SelectedRoom | null>(null);
  const [editingCharge, setEditingCharge] = useState<EditingCharge | null>(
    null,
  );

  const getRoomList = (houseName: string) =>
    data[houseName]?.roomOrder ??
    (data[houseName]?.rooms
      ? Object.keys(data[houseName].rooms).sort((a, b) =>
          a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }),
        )
      : []);

  const handleRenameHouse = (oldName: string) => {
    const newName = prompt("Nhập tên mới cho nhà trọ:", oldName);
    if (newName && newName.trim() && newName !== oldName) {
      const trimmed = newName.trim();
      setData((prev) => {
        const next = structuredClone(prev);
        next[trimmed] = next[oldName];
        delete next[oldName];
        return next;
      });
      if (selectedRoom?.house === oldName) {
        setSelectedRoom({ house: trimmed, room: selectedRoom.room });
      }
    }
  };

  const handleAddHouse = () => {
    const name = prompt("Nhập tên nhà trọ mới (ví dụ: Trọ Bình Thạnh):");
    if (name && name.trim()) {
      setData((prev) => ({
        ...prev,
        [name.trim()]: {
          config: { customCharges: createDefaultCustomCharges() },
          rooms: {},
        },
      }));
    }
  };

  const handleDeleteHouse = (houseName: string) => {
    if (
      confirm(`Bạn có chắc muốn xóa "${houseName}" và toàn bộ dữ liệu không?`)
    ) {
      setData((prev) => {
        const next = structuredClone(prev);
        delete next[houseName];
        return next;
      });
      if (selectedRoom?.house === houseName) {
        setSelectedRoom(null);
      }
    }
  };

  const handleAddRoom = (houseName: string, value: string) => {
    setData((prev) => {
      const next = structuredClone(prev);
      if (next[houseName]) {
        next[houseName].roomOrder ??= Object.keys(next[houseName].rooms);

        value.split(",").forEach((room) => {
          const trimmed = room.trim();
          if (trimmed) {
            next[houseName].rooms[trimmed] ??= { months: {} };
            if (
              next[houseName].roomOrder &&
              !next[houseName].roomOrder.includes(trimmed)
            ) {
              next[houseName].roomOrder.push(trimmed);
            }
          }
        });
      }
      return next;
    });
  };

  const handleDeleteRoom = (houseName: string, room: string) => {
    if (
      confirm(
        `Bạn có chắc muốn xóa phòng "${room}" không? Toàn bộ số liệu các tháng sẽ bị xóa.`,
      )
    ) {
      setData((prev) => {
        const next = structuredClone(prev);
        if (next[houseName]) {
          delete next[houseName].rooms[room];

          if (next[houseName].roomOrder) {
            next[houseName].roomOrder = next[houseName].roomOrder.filter(
              (r: string) => r !== room,
            );
          }
        }
        return next;
      });
    }
  };

  const handleMoveRoom = (houseName: string, direction: "left" | "right") => {
    if (!selectedRoom || selectedRoom.house !== houseName) return;
    const roomList = getRoomList(houseName);
    const currentIndex = roomList.indexOf(selectedRoom.room);
    if (currentIndex === -1) return;

    const targetIndex =
      direction === "left" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= roomList.length) return;

    const newOrder = [...roomList];
    [newOrder[currentIndex], newOrder[targetIndex]] = [
      newOrder[targetIndex],
      newOrder[currentIndex],
    ];

    setData((prev) => {
      const next = structuredClone(prev);
      next[houseName].roomOrder = newOrder;
      return next;
    });
  };

  const handleConfigChange = (
    houseName: string,
    field: keyof HouseConfig,
    rawValue: string,
  ) => {
    const val = rawValue.trim() === "" ? undefined : Number(rawValue);
    updateHouseConfig(houseName, { [field]: val });
  };

  const handleAddCharge = (houseName: string) => {
    const rawName = prompt(
      "Nhập tên khoản thu mới (ví dụ: Wifi, Gửi xe, Vệ sinh...):",
    );
    const trimmed = rawName?.trim();
    if (!trimmed) return;

    const currentCharges = getHouseCustomCharges(data[houseName]?.config);
    const nextCharges: CustomCharge[] = [
      ...currentCharges,
      { id: generateChargeId(), name: trimmed },
    ];
    updateHouseConfig(houseName, {
      customCharges: nextCharges,
      defaultTrashFee: undefined,
    });
  };

  const handleChargePriceChange = (
    houseName: string,
    chargeId: string,
    rawValue: string,
  ) => {
    const val = rawValue.trim() === "" ? undefined : Number(rawValue);
    const currentCharges = getHouseCustomCharges(data[houseName]?.config);
    const nextCharges = currentCharges.map((charge) =>
      charge.id === chargeId ? { ...charge, defaultPrice: val } : charge,
    );
    updateHouseConfig(houseName, {
      customCharges: nextCharges,
      defaultTrashFee: undefined,
    });
  };

  const handleCommitRenameCharge = () => {
    if (!editingCharge) return;
    const { house: houseName, id, name } = editingCharge;
    const trimmed = name.trim();
    if (trimmed) {
      const currentCharges = getHouseCustomCharges(data[houseName]?.config);
      const nextCharges = currentCharges.map((charge) =>
        charge.id === id ? { ...charge, name: trimmed } : charge,
      );
      updateHouseConfig(houseName, {
        customCharges: nextCharges,
        defaultTrashFee: undefined,
      });
    }
    setEditingCharge(null);
  };

  const handleDeleteCharge = (houseName: string, charge: CustomCharge) => {
    if (confirm(`Bạn có chắc muốn xóa khoản thu "${charge.name}" không?`)) {
      setData((prev) => {
        const next = structuredClone(prev);
        if (!next[houseName]) return prev;

        next[houseName].config ??= {};
        const currentCharges = getHouseCustomCharges(next[houseName].config);
        next[houseName].config.customCharges = currentCharges.filter(
          (c) => c.id !== charge.id,
        );
        delete next[houseName].config.defaultTrashFee;

        if (next[houseName].rooms) {
          for (const roomObj of Object.values(next[houseName].rooms)) {
            if (roomObj.config?.customCharges) {
              delete roomObj.config.customCharges[charge.id];
            }
            if (
              charge.id === DEFAULT_TRASH_CHARGE_ID &&
              roomObj.config &&
              "trashFee" in roomObj.config
            ) {
              delete roomObj.config.trashFee;
            }
          }
        }

        return next;
      });
      if (editingCharge?.house === houseName && editingCharge.id === charge.id) {
        setEditingCharge(null);
      }
    }
  };

  return (
    <>
      <Accordion className="w-full max-w-md lg:max-w-none">
        {houses.length !== 0 ? (
          houses.map((houseName) => {
            const roomList = getRoomList(houseName);
            const customCharges = getHouseCustomCharges(data[houseName]?.config);
            const activeRoomInHouse =
              selectedRoom?.house === houseName ? selectedRoom.room : null;

            return (
              <Accordion.Item key={houseName}>
                <Accordion.Heading>
                  <Accordion.Trigger className="text-lg font-bold">
                    {houseName}
                    <Accordion.Indicator>
                      <ChevronDown />
                    </Accordion.Indicator>
                  </Accordion.Trigger>
                </Accordion.Heading>
                <Accordion.Panel>
                  <Accordion.Body>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onPress={() => handleRenameHouse(houseName)}
                      >
                        <Pencil /> Sửa tên
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onPress={() => handleDeleteHouse(houseName)}
                      >
                        <TrashBin />
                        Xóa nhà
                      </Button>
                    </div>

                    <div className="mt-6 flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
                      <div>
                        <h3 className="font-semibold text-sm mb-2">
                          Bảng giá dịch vụ
                        </h3>
                        <div className="rounded-xl border divide-y divide-border/50">
                          <PriceInputItem
                            icon={
                              <Thunderbolt className="size-4 text-amber-600" />
                            }
                            label="Giá điện"
                            value={data[houseName]?.config?.electricityRate}
                            placeholder="3.500"
                            unit="đ/kWh"
                            onChange={(val: string) =>
                              handleConfigChange(
                                houseName,
                                "electricityRate",
                                val,
                              )
                            }
                          />

                          <PriceInputItem
                            icon={<Droplet className="size-4 text-cyan-600" />}
                            label="Giá nước"
                            value={data[houseName]?.config?.waterRate}
                            placeholder={
                              data[houseName]?.config?.waterBillingType ===
                              "person"
                                ? "100.000"
                                : "28.000"
                            }
                            unit={
                              <Button
                                variant="outline"
                                className="text-[11px] text-inherit w-fit whitespace-nowrap px-1 h-7"
                                onPress={() => {
                                  const current =
                                    data[houseName]?.config?.waterBillingType;
                                  updateHouseConfig(houseName, {
                                    waterBillingType:
                                      current === "person" ? "m3" : "person",
                                  });
                                }}
                              >
                                {data[houseName]?.config?.waterBillingType ===
                                "person"
                                  ? "đ/người"
                                  : "đ/m³"}
                              </Button>
                            }
                            onChange={(val: string) =>
                              handleConfigChange(houseName, "waterRate", val)
                            }
                          />

                          <PriceInputItem
                            icon={<House className="size-4" />}
                            label="Tiền phòng"
                            value={data[houseName]?.config?.defaultRoomPrice}
                            placeholder="2.000.000"
                            unit="đ"
                            onChange={(val: string) =>
                              handleConfigChange(
                                houseName,
                                "defaultRoomPrice",
                                val,
                              )
                            }
                          />

                          {customCharges.map((charge) => {
                            const isEditingThis =
                              editingCharge?.house === houseName &&
                              editingCharge.id === charge.id;

                            return (
                              <div
                                key={charge.id}
                                className="group flex items-center justify-between gap-2 pl-3 py-1.5"
                              >
                                <div className="flex items-center gap-1.5 text-xs font-medium min-w-0 flex-1">
                                  <Tag className="size-4 shrink-0 text-muted" />
                                  {isEditingThis ? (
                                    <Input
                                      autoFocus
                                      aria-label="Tên khoản thu"
                                      className="h-7 text-xs w-full min-w-0"
                                      value={editingCharge.name}
                                      onChange={(e) =>
                                        setEditingCharge({
                                          ...editingCharge,
                                          name: e.target.value,
                                        })
                                      }
                                      onBlur={handleCommitRenameCharge}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          e.preventDefault();
                                          handleCommitRenameCharge();
                                        } else if (e.key === "Escape") {
                                          setEditingCharge(null);
                                        }
                                      }}
                                    />
                                  ) : (
                                    <>
                                      <span
                                        className="truncate cursor-pointer"
                                        title={charge.name}
                                        onClick={() =>
                                          setEditingCharge({
                                            house: houseName,
                                            id: charge.id,
                                            name: charge.name,
                                          })
                                        }
                                      >
                                        {charge.name}
                                      </span>
                                      <span className="flex items-center gap-0.5 shrink-0 [@media(hover:hover)]:hidden [@media(hover:hover)]:group-hover:flex [@media(hover:hover)]:group-focus-within:flex">
                                        <button
                                          type="button"
                                          aria-label={`Đổi tên ${charge.name}`}
                                          className="text-muted hover:text-foreground p-0.5 rounded cursor-pointer"
                                          onClick={() =>
                                            setEditingCharge({
                                              house: houseName,
                                              id: charge.id,
                                              name: charge.name,
                                            })
                                          }
                                        >
                                          <Pencil className="size-3" />
                                        </button>
                                        <button
                                          type="button"
                                          aria-label={`Xóa ${charge.name}`}
                                          className="text-muted hover:text-danger p-0.5 rounded cursor-pointer"
                                          onClick={() =>
                                            handleDeleteCharge(
                                              houseName,
                                              charge,
                                            )
                                          }
                                        >
                                          <Xmark className="size-3.5" />
                                        </button>
                                      </span>
                                    </>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <Input
                                    type="number"
                                    aria-label={`Giá mặc định ${charge.name}`}
                                    className="w-24 text-right text-xs h-7"
                                    value={
                                      charge.defaultPrice?.toString() ?? ""
                                    }
                                    placeholder="0"
                                    onChange={(e) =>
                                      handleChargePriceChange(
                                        houseName,
                                        charge.id,
                                        e.target.value,
                                      )
                                    }
                                  />
                                  <span className="text-[11px] text-muted min-w-14 w-fit whitespace-nowrap">
                                    đ
                                  </span>
                                </div>
                              </div>
                            );
                          })}

                          <button
                            type="button"
                            className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-muted hover:text-foreground hover:bg-default/40 transition-colors cursor-pointer rounded-b-xl"
                            onClick={() => handleAddCharge(houseName)}
                          >
                            <Plus className="size-3.5" />
                            <span>Thêm khoản thu</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-semibold text-sm mb-2">
                          Danh sách phòng
                        </h3>
                        <form
                          className="flex gap-2 mb-3"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const form = e.currentTarget;
                            const input = form.elements.namedItem(
                              "roomInput",
                            ) as HTMLInputElement;
                            if (input && input.value.trim()) {
                              handleAddRoom(houseName, input.value);
                              input.value = "";
                            }
                          }}
                        >
                          <Input
                            name="roomInput"
                            aria-label="Tên phòng"
                            placeholder="P.101,P.102,P.201..."
                            className="w-full"
                          />
                          <Button type="submit" variant="tertiary" isIconOnly>
                            <Plus />
                          </Button>
                        </form>

                        <div className="flex flex-wrap gap-2">
                          {roomList.map((room) => {
                            const isSelected = activeRoomInHouse === room;
                            return (
                              <Chip
                                key={room}
                                className={`cursor-pointer select-none hover:bg-default-hover ${
                                  isSelected &&
                                  "ring-1 ring-accent bg-primary-soft text-accent"
                                }`}
                                onClick={() =>
                                  setSelectedRoom(
                                    isSelected
                                      ? null
                                      : { house: houseName, room },
                                  )
                                }
                              >
                                {room}
                              </Chip>
                            );
                          })}
                        </div>

                        {activeRoomInHouse && (
                          <div className="flex justify-center items-center gap-2 mt-3">
                            <Button
                              size="sm"
                              variant="tertiary"
                              isIconOnly
                              isDisabled={
                                roomList.indexOf(activeRoomInHouse) === 0
                              }
                              onPress={() => handleMoveRoom(houseName, "left")}
                            >
                              <ChevronLeft className="size-4" />
                            </Button>

                            <Button
                              size="sm"
                              variant="danger-soft"
                              isIconOnly
                              onPress={() => {
                                handleDeleteRoom(houseName, activeRoomInHouse);
                                setSelectedRoom(null);
                              }}
                            >
                              <TrashBin className="size-4" />
                            </Button>

                            <Button
                              size="sm"
                              variant="tertiary"
                              isIconOnly
                              isDisabled={
                                roomList.indexOf(activeRoomInHouse) ===
                                roomList.length - 1
                              }
                              onPress={() => handleMoveRoom(houseName, "right")}
                            >
                              <ChevronRight className="size-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </Accordion.Body>
                </Accordion.Panel>
              </Accordion.Item>
            );
          })
        ) : (
          <div className="text-center py-6 text-muted">
            <p className="text-sm font-medium">Chưa có nhà trọ nào</p>
            <p className="text-xs mt-1">
              Bấm nút bên dưới để thêm nhà trọ đầu tiên
            </p>
          </div>
        )}
      </Accordion>
      <Button
        variant="outline"
        className="w-full mt-4"
        onPress={handleAddHouse}
      >
        <Plus /> Thêm nhà trọ
      </Button>
    </>
  );
}
