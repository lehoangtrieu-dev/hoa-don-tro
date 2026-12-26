import { useId, useLayoutEffect, useRef, useState } from "react";
import { Tabs } from "@heroui/react";
import {
  ArrowShapeTurnUpRight,
  Droplet,
  House,
  Persons,
  Receipt,
  Thunderbolt,
  TrashBin,
} from "@gravity-ui/icons";

// Sample rates – the same numbers as the README invoice (defaults → 3.090.000 ₫).
const RATES = {
  electricity: 3500,
  waterM3: 28000,
  waterPerson: 100000,
  trash: 30000,
};

type WaterMode = "m3" | "person";

const vnd = (n: number) => `${n.toLocaleString("vi-VN")} ₫`;
const millions = (n: number) =>
  `${(n / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} triệu`;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const accentColor = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() ||
  "#0485F7";

/** Tweens its text between values without re-rendering React on every frame. */
const AnimatedNumber = ({
  value,
  className,
}: {
  value: number;
  className?: string;
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const shownRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = shownRef.current;
    if (from === null || from === value || prefersReducedMotion()) {
      shownRef.current = value;
      el.textContent = vnd(value);
      return;
    }

    const start = performance.now();
    const duration = 450;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const current = Math.round(from + (value - from) * eased);
      shownRef.current = current;
      el.textContent = vnd(current);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span ref={ref} className={className} aria-hidden="true" />
      <span className="sr-only">{vnd(value)}</span>
    </>
  );
};

interface RangeFieldProps {
  label: string;
  icon: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  color: string;
  format: (n: number) => string;
  onChange: (n: number) => void;
}

const RangeField = ({
  label,
  icon,
  value,
  min,
  max,
  step,
  color,
  format,
  onChange,
}: RangeFieldProps) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="flex items-center gap-2 text-sm font-semibold">
          {icon}
          {label}
        </label>
        <output
          htmlFor={id}
          className="rounded-full bg-default px-2.5 py-0.5 text-sm font-bold tabular-nums"
        >
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        style={
          {
            "--min": min,
            "--max": max,
            "--val": value,
            "--fill": color,
          } as React.CSSProperties
        }
      />
    </div>
  );
};

interface BillRowProps {
  icon: React.ReactNode;
  iconClass: string;
  label: string;
  detail: string;
  amount: number;
}

const BillRow = ({ icon, iconClass, label, detail, amount }: BillRowProps) => {
  const ref = useRef<HTMLLIElement>(null);
  const prevRef = useRef(amount);

  // Briefly highlight the row whose amount just changed.
  useLayoutEffect(() => {
    if (prevRef.current === amount) return;
    prevRef.current = amount;
    ref.current?.animate(
      [
        { backgroundColor: `color-mix(in oklab, ${accentColor()} 16%, transparent)` },
        { backgroundColor: "transparent" },
      ],
      { duration: 700, easing: "ease-out" },
    );
  }, [amount]);

  return (
    <li ref={ref} className="flex items-center gap-3 rounded-xl px-2 py-2.5">
      <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${iconClass}`}>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className="truncate text-xs text-muted tabular-nums">{detail}</p>
      </div>
      <AnimatedNumber value={amount} className="text-sm font-semibold tabular-nums" />
    </li>
  );
};

export const BillCalculator = () => {
  const [kwh, setKwh] = useState(80);
  const [waterMode, setWaterMode] = useState<WaterMode>("m3");
  const [m3, setM3] = useState(10);
  const [people, setPeople] = useState(2);
  const [rent, setRent] = useState(2_500_000);

  const now = new Date();
  const monthLabel = `Tháng ${now.getMonth() + 1}/${now.getFullYear()}`;

  const electricityCost = kwh * RATES.electricity;
  const waterCost =
    waterMode === "m3" ? m3 * RATES.waterM3 : people * RATES.waterPerson;
  const total = electricityCost + waterCost + RATES.trash + rent;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.05fr] lg:gap-8">
      {/* Controls */}
      <div className="min-w-0 flex flex-col gap-5 rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <RangeField
          label="Điện tiêu thụ"
          icon={<Thunderbolt className="text-amber-500" />}
          value={kwh}
          min={0}
          max={400}
          step={1}
          color="oklch(0.77 0.17 70)"
          format={(n) => `${n} kWh`}
          onChange={setKwh}
        />

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Droplet className="text-cyan-500" />
              Tiền nước tính theo
            </span>
            <Tabs
              selectedKey={waterMode}
              onSelectionChange={(key) => setWaterMode(String(key) as WaterMode)}
            >
              <Tabs.ListContainer>
                <Tabs.List aria-label="Cách tính tiền nước">
                  <Tabs.Tab id="m3" className="text-xs whitespace-nowrap">
                    <span className="whitespace-nowrap">Số khối (m³)</span>
                    <Tabs.Indicator />
                  </Tabs.Tab>
                  <Tabs.Tab id="person" className="text-xs whitespace-nowrap">
                    <span className="whitespace-nowrap">Số người</span>
                    <Tabs.Indicator />
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs.ListContainer>
            </Tabs>
          </div>
          {waterMode === "m3" ? (
            <RangeField
              label="Nước tiêu thụ"
              icon={<Droplet className="text-cyan-500" />}
              value={m3}
              min={0}
              max={40}
              step={1}
              color="oklch(0.72 0.13 215)"
              format={(n) => `${n} m³`}
              onChange={setM3}
            />
          ) : (
            <RangeField
              label="Số người ở"
              icon={<Persons className="text-cyan-500" />}
              value={people}
              min={1}
              max={8}
              step={1}
              color="oklch(0.72 0.13 215)"
              format={(n) => `${n} người`}
              onChange={setPeople}
            />
          )}
        </div>

        <RangeField
          label="Tiền phòng"
          icon={<House className="text-accent" />}
          value={rent}
          min={1_000_000}
          max={6_000_000}
          step={100_000}
          color="var(--accent)"
          format={millions}
          onChange={setRent}
        />

        <p className="rounded-2xl bg-default/60 px-4 py-3 text-xs leading-relaxed text-muted">
          Đơn giá mẫu: {vnd(RATES.electricity)}/kWh · {vnd(RATES.waterM3)}/m³ ·{" "}
          {vnd(RATES.waterPerson)}/người · rác {vnd(RATES.trash)}. Trong ứng dụng,
          bạn tự đặt đơn giá cho từng nhà và từng phòng.
        </p>
      </div>

      {/* Invoice */}
      <div className="glow-card min-w-0">
        <div className="glow-card-inner receipt flex h-full flex-col p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-accent-soft text-accent">
                <Receipt className="size-5" />
              </span>
              <div>
                <p className="text-xl font-black leading-tight">P.101</p>
                <p className="text-xs text-muted">Trọ Bình Thạnh</p>
              </div>
            </div>
            <span className="rounded-full bg-default px-3 py-1 text-xs font-semibold">
              {monthLabel}
            </span>
          </div>

          <ul className="mt-4 flex flex-col">
            <BillRow
              icon={<Thunderbolt />}
              iconClass="bg-amber-500/15 text-amber-600"
              label="Tiền điện"
              detail={`${kwh} kWh × ${vnd(RATES.electricity)}`}
              amount={electricityCost}
            />
            <BillRow
              icon={<Droplet />}
              iconClass="bg-cyan-500/15 text-cyan-600"
              label="Tiền nước"
              detail={
                waterMode === "m3"
                  ? `${m3} m³ × ${vnd(RATES.waterM3)}`
                  : `${people} người × ${vnd(RATES.waterPerson)}`
              }
              amount={waterCost}
            />
            <BillRow
              icon={<TrashBin />}
              iconClass="bg-default text-muted"
              label="Tiền rác"
              detail="Cố định hằng tháng"
              amount={RATES.trash}
            />
            <BillRow
              icon={<House />}
              iconClass="bg-accent-soft text-accent"
              label="Tiền phòng"
              detail={millions(rent)}
              amount={rent}
            />
          </ul>

          <div className="receipt-divider my-3" aria-hidden="true" />

          <div className="flex items-end justify-between gap-3 px-2">
            <span className="text-sm font-semibold text-muted">Tổng cộng</span>
            <AnimatedNumber
              value={total}
              className="text-gradient text-3xl font-black tabular-nums sm:text-4xl"
            />
          </div>

          <p className="mt-auto flex items-center gap-2 pt-5 text-xs text-muted">
            <ArrowShapeTurnUpRight className="size-4 shrink-0 text-accent" />
            Xuất hóa đơn này thành ảnh và gửi qua Zalo, Messenger chỉ với một chạm.
          </p>
        </div>
      </div>
    </div>
  );
};
