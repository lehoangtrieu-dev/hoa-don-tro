import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, Tabs } from "@heroui/react";
import {
  ArrowRotateRight,
  CircleCheckFill,
  Droplet,
  Thunderbolt,
} from "@gravity-ui/icons";
import electricMeterPhoto from "../../assets/meter-electric.webp";
import waterMeterPhoto from "../../assets/meter-water.webp";

type MeterKind = "electricity" | "water";
type Phase = "idle" | "scanning" | "reading" | "filling" | "done";
type CellState = "idle" | "active" | "read" | "dim" | "skipped";

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface MeterCellBox extends Box {
  isDecimal: boolean;
}

interface MeterReadingConfig {
  image: string;
  main: string;
  unit: string;
  label: string;
  counterBox: Box;
  cells: MeterCellBox[];
}

const READINGS: Record<MeterKind, MeterReadingConfig> = {
  electricity: {
    image: electricMeterPhoto,
    main: "10032",
    unit: "kWh",
    label: "điện",
    counterBox: { left: 33.8, top: 24.4, width: 30.2, height: 10.0 },
    cells: [
      { left: 34.4, top: 25.0, width: 3.6, height: 8.8, isDecimal: false },
      { left: 39.4, top: 25.0, width: 3.6, height: 8.8, isDecimal: false },
      { left: 44.4, top: 25.0, width: 3.6, height: 8.8, isDecimal: false },
      { left: 49.5, top: 25.0, width: 3.6, height: 8.8, isDecimal: false },
      { left: 54.5, top: 25.0, width: 3.6, height: 8.8, isDecimal: false },
      { left: 59.5, top: 25.0, width: 3.8, height: 8.8, isDecimal: true },
    ],
  },
  water: {
    image: waterMeterPhoto,
    main: "00070",
    unit: "m³",
    label: "nước",
    counterBox: { left: 23.2, top: 34.4, width: 49.2, height: 13.6 },
    cells: [
      { left: 24.4, top: 35.8, width: 4.1, height: 10.4, isDecimal: false },
      { left: 30.3, top: 35.8, width: 4.1, height: 10.4, isDecimal: false },
      { left: 36.3, top: 35.8, width: 4.1, height: 10.4, isDecimal: false },
      { left: 42.2, top: 35.8, width: 4.1, height: 10.4, isDecimal: false },
      { left: 48.2, top: 35.8, width: 4.1, height: 10.4, isDecimal: false },
      { left: 54.2, top: 35.8, width: 4.1, height: 10.4, isDecimal: true },
      { left: 60.2, top: 35.8, width: 4.1, height: 10.4, isDecimal: true },
      { left: 66.4, top: 35.8, width: 4.4, height: 10.4, isDecimal: true },
    ],
  },
};

const SCAN_MS = 1500;
const READ_STEP_MS = 220;
const SKIP_PAUSE_MS = 550;
const FLY_MS = 750;
const FLY_STAGGER_MS = 90;

const STATUS: Record<Phase, string> = {
  idle: "Sẵn sàng quét ảnh công tơ",
  scanning: "Đang phân tích ảnh…",
  reading: "Gemini đang đọc từng chữ số…",
  filling: "Đang điền số vào hóa đơn…",
  done: "",
};

const cellStateClass: Record<CellState, string> = {
  idle: "",
  active: "photo-cell--active",
  read: "photo-cell--read",
  dim: "photo-cell--dim",
  skipped: "photo-cell--skipped",
};

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const toBoxStyle = (box: Box): React.CSSProperties => ({
  left: `${box.left}%`,
  top: `${box.top}%`,
  width: `${box.width}%`,
  height: `${box.height}%`,
});

export const ScanDemo = () => {
  const [kind, setKind] = useState<MeterKind>("electricity");
  const [phase, setPhase] = useState<Phase>("idle");
  const [readIndex, setReadIndex] = useState(-1);
  const [runId, setRunId] = useState(0);

  const timersRef = useRef<number[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const bracketsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLDivElement>(null);

  const reading = READINGS[kind];
  const mainCount = reading.main.length;
  const value = String(Number(reading.main));
  const leadingZeros = mainCount - value.length;

  const run = useCallback((k: MeterKind) => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current.length = 0;
    const later = (fn: () => void, ms: number) =>
      timersRef.current.push(window.setTimeout(fn, ms));

    const count = READINGS[k].main.length;
    const significant = String(Number(READINGS[k].main)).length;
    setRunId((id) => id + 1);

    if (prefersReducedMotion()) {
      setReadIndex(count);
      setPhase("done");
      return;
    }

    setReadIndex(-1);
    setPhase("scanning");

    let t = SCAN_MS;
    later(() => setPhase("reading"), t);
    for (let i = 0; i <= count; i++) {
      later(() => setReadIndex(i), t + i * READ_STEP_MS);
    }
    t += count * READ_STEP_MS + SKIP_PAUSE_MS;
    later(() => setPhase("filling"), t);
    t += FLY_MS + significant * FLY_STAGGER_MS;
    later(() => setPhase("done"), t);
  }, []);

  // Preload both meter photos so switching Điện / Nước has no blank frame.
  useEffect(() => {
    const preload = new Image();
    preload.src = waterMeterPhoto;
  }, []);

  // Auto-play once, the first time the demo scrolls into view.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const timers = timersRef.current;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        timers.push(window.setTimeout(() => run("electricity"), 700));
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [run]);

  // Move the camera "focus brackets" from the whole photo onto the counter window.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const brackets = bracketsRef.current;
    if (!viewport || !brackets) return;

    const place = () => {
      const vp = viewport.getBoundingClientRect();
      const counter =
        phase === "idle" || phase === "scanning"
          ? null
          : viewport.querySelector<HTMLElement>("[data-counter]");
      if (!counter) {
        const inset = 12;
        brackets.style.left = `${inset}px`;
        brackets.style.top = `${inset}px`;
        brackets.style.width = `${vp.width - inset * 2}px`;
        brackets.style.height = `${vp.height - inset * 2}px`;
        return;
      }
      const r = counter.getBoundingClientRect();
      const pad = 6;
      brackets.style.left = `${r.left - vp.left - pad}px`;
      brackets.style.top = `${r.top - vp.top - pad}px`;
      brackets.style.width = `${r.width + pad * 2}px`;
      brackets.style.height = `${r.height + pad * 2}px`;
    };

    place();
    const ro = new ResizeObserver(place);
    ro.observe(viewport);
    return () => ro.disconnect();
  }, [phase, kind]);

  // FLIP: each digit lifts off its drum in the real photo and flies into the input.
  useLayoutEffect(() => {
    if (phase !== "filling") return;
    const viewport = viewportRef.current;
    const input = inputRef.current;
    if (!viewport || !input) return;

    input
      .querySelectorAll<HTMLElement>("[data-target]")
      .forEach((target, j) => {
        const source = viewport.querySelector<HTMLElement>(
          `[data-cell="${leadingZeros + j}"]`,
        );
        if (!source) return;
        const a = source.getBoundingClientRect();
        const b = target.getBoundingClientRect();
        const dx = a.left + a.width / 2 - (b.left + b.width / 2);
        const dy = a.top + a.height / 2 - (b.top + b.height / 2);
        const s = a.height / b.height;
        const from = `translate(${dx}px, ${dy}px) scale(${s})`;
        const mid = `translate(${dx * 0.45}px, ${dy * 0.55 - 28}px) scale(${((s + 1) / 2) * 1.15})`;

        target.animate(
          [
            { transform: from, opacity: 0, offset: 0 },
            { transform: from, opacity: 1, offset: 0.08 },
            { transform: mid, opacity: 1, offset: 0.55 },
            { transform: "none", opacity: 1, offset: 1 },
          ],
          {
            duration: FLY_MS,
            delay: j * FLY_STAGGER_MS,
            easing: "cubic-bezier(.3,.7,.2,1)",
            fill: "backwards",
          },
        );
      });
  }, [phase, leadingZeros, runId]);

  const cellStates: CellState[] = reading.cells.map((cell, i) => {
    if (phase === "idle" || phase === "scanning") return "idle";
    if (cell.isDecimal) return readIndex >= mainCount ? "skipped" : "idle";
    if (i === readIndex) return "active";
    if (i < readIndex) {
      return phase !== "reading" && i < leadingZeros ? "dim" : "read";
    }
    return "idle";
  });

  const isFilled = phase === "filling" || phase === "done";
  const accentClass = kind === "electricity" ? "scan--electric" : "scan--water";

  return (
    <div ref={rootRef} className={`scan-demo glow-card ${accentClass}`}>
      <div className="glow-card-inner p-4 sm:p-5">
        <div className="flex items-center justify-center">
          <Tabs
            selectedKey={kind}
            onSelectionChange={(key) => {
              const next = String(key) as MeterKind;
              if (next === kind) return;
              setKind(next);
              run(next);
            }}
          >
            <Tabs.ListContainer>
              <Tabs.List aria-label="Chọn loại công tơ">
                <Tabs.Tab id="electricity">
                  <span className="flex items-center gap-1 text-amber-600">
                    <Thunderbolt />
                    Điện
                    <Tabs.Indicator />
                  </span>
                </Tabs.Tab>
                <Tabs.Tab id="water">
                  <span className="flex items-center gap-1 text-cyan-600">
                    <Droplet />
                    Nước
                    <Tabs.Indicator />
                  </span>
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.ListContainer>
          </Tabs>
        </div>

        <div ref={viewportRef} className="scan-viewport mt-4">
          <img
            key={kind}
            src={reading.image}
            alt={`Ảnh chụp thực tế đồng hồ ${reading.label}, chỉ số ${value} ${reading.unit}`}
            width={900}
            height={675}
            decoding="async"
            fetchPriority={kind === "electricity" ? "high" : "auto"}
            className="block size-full object-cover select-none"
            draggable={false}
          />

          {/* Invisible anchor matching the counter window so brackets snap to it */}
          <div
            data-counter
            className="pointer-events-none absolute"
            style={toBoxStyle(reading.counterBox)}
            aria-hidden="true"
          />

          {/* Per-digit detection overlays aligned directly to the real meter drums */}
          {reading.cells.map((cell, i) => (
            <span
              key={`${kind}-${i}`}
              data-cell={i}
              className={`photo-cell ${cellStateClass[cellStates[i] ?? "idle"]}`}
              style={toBoxStyle(cell)}
              aria-hidden="true"
            />
          ))}

          {phase === "scanning" && (
            <>
              <span key={`flash-${runId}`} className="scan-flash" aria-hidden="true" />
              <span key={`beam-${runId}`} className="scan-beam" aria-hidden="true" />
            </>
          )}

          <div
            ref={bracketsRef}
            className={`scan-brackets ${phase === "idle" ? "" : "scan-brackets--live"}`}
            aria-hidden="true"
          >
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center" aria-hidden="true">
          <span className={`scan-connector ${isFilled ? "scan-connector--on" : ""}`} />
        </div>

        <div
          ref={inputRef}
          className={`scan-input mt-2 ${phase === "done" ? "scan-input--done" : ""}`}
        >
          <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-muted">
            Chỉ số mới
          </span>
          <div className="flex items-baseline gap-2">
            <span className="min-h-10 text-4xl font-black tabular-nums">
              {isFilled ? (
                [...value].map((d, j) => (
                  <span
                    key={`${kind}-${runId}-${j}`}
                    data-target
                    className="inline-block"
                  >
                    {d}
                  </span>
                ))
              ) : (
                <span className="text-muted/50 font-semibold text-2xl">
                  Nhập số
                </span>
              )}
            </span>
            <span className="text-3xl font-light">{reading.unit}</span>
          </div>
        </div>

        <div className="mt-4 flex min-h-9 items-center justify-between gap-3">
          <p className="text-sm text-muted" aria-live="polite">
            {phase === "done" ? (
              <span className="scan-done-chip inline-flex items-center gap-1.5 font-semibold text-success-soft-foreground">
                <CircleCheckFill className="size-4 text-success" />
                Đã nhận diện {Number(value).toLocaleString("vi-VN")}{" "}
                {reading.unit}
              </span>
            ) : (
              STATUS[phase]
            )}
          </p>
          <Button
            variant="tertiary"
            size="sm"
            onPress={() => run(kind)}
            className="shrink-0"
          >
            <ArrowRotateRight />
            {phase === "idle" ? "Quét thử" : "Quét lại"}
          </Button>
        </div>
      </div>
    </div>
  );
};
