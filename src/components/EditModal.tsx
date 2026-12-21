import { useState } from "react";
import { PencilToSquare, House, Person, Tag } from "@gravity-ui/icons";
import { Button, Modal, TextField, Input, Label } from "@heroui/react";
import type { RoomConfig, HouseConfig } from "./../type";
import {
  getHouseCustomCharges,
  getRoomChargeOverride,
} from "../utils/customCharges";

interface Props {
  config?: RoomConfig;
  houseConfig?: HouseConfig;
  onSave: (fields: Partial<RoomConfig>) => void;
}

const buildChargeValueMap = (
  houseConfig?: HouseConfig,
  roomConfig?: RoomConfig,
): Record<string, string> => {
  const charges = getHouseCustomCharges(houseConfig);
  const map: Record<string, string> = {};
  for (const charge of charges) {
    const override = getRoomChargeOverride(charge, roomConfig);
    map[charge.id] = override !== undefined ? override.toString() : "";
  }
  return map;
};

export function EditModal({ config, houseConfig, onSave }: Props) {
  const charges = getHouseCustomCharges(houseConfig);

  const [price, setPrice] = useState(config?.roomPrice?.toString() ?? "");
  const [chargeValues, setChargeValues] = useState<Record<string, string>>(() =>
    buildChargeValueMap(houseConfig, config),
  );
  const [people, setPeople] = useState(
    config?.peopleCount !== undefined ? config.peopleCount.toString() : "",
  );

  const resetForm = () => {
    setPrice(config?.roomPrice?.toString() ?? "");
    setChargeValues(buildChargeValueMap(houseConfig, config));
    setPeople(
      config?.peopleCount !== undefined ? config.peopleCount.toString() : "",
    );
  };

  const isWaterByPerson = houseConfig?.waterBillingType === "person";

  const defaultPriceText = houseConfig?.defaultRoomPrice
    ? `${houseConfig.defaultRoomPrice.toLocaleString("vi-VN")}`
    : "2.000.000";

  const handleSave = () => {
    const nextCustomCharges: Record<string, number> = {};
    for (const charge of charges) {
      const raw = chargeValues[charge.id] ?? "";
      if (raw.trim() !== "") {
        const parsed = Number(raw);
        if (!isNaN(parsed)) {
          nextCustomCharges[charge.id] = parsed;
        }
      }
    }

    onSave({
      roomPrice: price.trim() === "" ? undefined : Number(price),
      trashFee: undefined,
      customCharges: nextCustomCharges,
      peopleCount: people.trim() === "" ? undefined : Number(people),
    });
  };

  return (
    <Modal onOpenChange={(isOpen) => isOpen && resetForm()}>
      <Button variant="secondary">
        <PencilToSquare />
        Chỉnh sửa
      </Button>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-90">
            <Modal.CloseTrigger />
            <Modal.Header className="flex-row items-center">
              <Modal.Icon className="bg-default text-foreground">
                <PencilToSquare className="size-5" />
              </Modal.Icon>
              <Modal.Heading>Chỉnh sửa phòng</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              {isWaterByPerson && (
                <TextField
                  className="w-full mt-2"
                  type="number"
                  variant="secondary"
                >
                  <Label className="flex items-center gap-1.5">
                    <Person className="size-4" />
                    Số người ở (tính tiền nước)
                  </Label>
                  <div className="flex gap-2 items-center">
                    <Input
                      className="w-full"
                      type="number"
                      min={1}
                      value={people}
                      onChange={(e) => setPeople(e.target.value)}
                      placeholder="1"
                    />
                    <span>người</span>
                  </div>
                </TextField>
              )}
              <TextField
                className="w-full mt-3"
                type="number"
                variant="secondary"
              >
                <Label className="flex items-center gap-1.5">
                  <House className="size-4" />
                  Tiền phòng
                </Label>
                <div className="flex gap-2 items-center">
                  <Input
                    className="w-full"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder={defaultPriceText}
                  />
                  <span>đ</span>
                </div>
              </TextField>
              {charges.map((charge) => {
                const defaultChargeText = (
                  charge.defaultPrice ?? 0
                ).toLocaleString("vi-VN");

                return (
                  <TextField
                    key={charge.id}
                    className="w-full mt-3"
                    type="number"
                    variant="secondary"
                  >
                    <Label className="flex items-center gap-1.5">
                      <Tag className="size-4" />
                      {charge.name}
                    </Label>
                    <div className="flex gap-2 items-center">
                      <Input
                        className="w-full"
                        value={chargeValues[charge.id] ?? ""}
                        onChange={(e) =>
                          setChargeValues((prev) => ({
                            ...prev,
                            [charge.id]: e.target.value,
                          }))
                        }
                        placeholder={defaultChargeText}
                      />
                      <span>đ</span>
                    </div>
                  </TextField>
                );
              })}
            </Modal.Body>
            <Modal.Footer>
              <Button className="w-full" slot="close" onPress={handleSave}>
                Xong
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
