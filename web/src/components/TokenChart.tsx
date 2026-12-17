import { useEffect, useMemo, useRef, useState } from "react";
import {
  createChart,
  CandlestickSeries,
  HistogramSeries,
  ColorType,
  CrosshairMode,
  type UTCTimestamp,
  type IChartApi,
} from "lightweight-charts";
import { StockBadge, formatUsd } from "./Brand";

export interface ChartSwapLog {
  txHash: string;
  trader: string;
  isBuy: boolean;
  anchorAmount: number;
  tokenAmount: number;
  spotPriceAnchor: number;
  timestamp: number;
}

type CandleInterval = "1m" | "5m" | "15m" | "1h" | "4h";

const INTERVAL_SECONDS: Record<CandleInterval, number> = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "1h": 3600,
  "4h": 14400,
};

interface TokenChartProps {
  symbol: string;
  anchorSymbol: string;
  pairTicker: string;
  anchorPriceUsd: number;
  totalSupply: number;
  currentSpotAnchor: number;
  createdAt: number;
  volume24hUsd: number;
  tradeCount: number;
  swapLogs: ChartSwapLog[];
}

interface OhlcPoint {
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function formatAxisVal(val: number, mode: "mcap" | "price", inAnchor: boolean, pairTicker: string): string {
  if (!Number.isFinite(val)) return "0";
  if (mode === "mcap") {
    if (inAnchor) {
      if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M ${pairTicker}`;
      if (val >= 1_000) return `${(val / 1_000).toFixed(2)}K ${pairTicker}`;
      return `${val.toFixed(3)} ${pairTicker}`;
    }
    return formatUsd(val);
  }
  const prefix = inAnchor ? "" : "$";
  const suffix = inAnchor ? ` ${pairTicker}` : "";
  if (val === 0) return `${prefix}0${suffix}`;
  if (val < 0.000001) return `${prefix}${val.toExponential(2)}${suffix}`;
  if (val < 0.01) return `${prefix}${val.toFixed(8)}${suffix}`;
  if (val < 1) return `${prefix}${val.toFixed(5)}${suffix}`;
  return `${prefix}${val.toFixed(3)}${suffix}`;
}

export function TokenChart({
  symbol,
  anchorSymbol,
  pairTicker,
  anchorPriceUsd,
  totalSupply,
  currentSpotAnchor,
  createdAt,
  volume24hUsd,
  tradeCount,
  swapLogs,
}: TokenChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);

  const [interval, setInterval] = useState<CandleInterval>("5m");
  const [mode, setMode] = useState<"mcap" | "price">("mcap");
  const [inAnchor, setInAnchor] = useState(false);
  const [hovered, setHovered] = useState<OhlcPoint | null>(null);

  const candles = useMemo<OhlcPoint[]>(() => {
    const step = INTERVAL_SECONDS[interval];
    const mult = (mode === "mcap" ? totalSupply : 1) * (inAnchor ? 1 : anchorPriceUsd);
    const currentVal = Math.max(currentSpotAnchor * mult, 1e-12);
    const nowSec = Math.floor(Date.now() / 1000);
    const launchSec = createdAt > 0 ? createdAt : nowSec - step * 12;

    const sorted = [...swapLogs].sort((a, b) => a.timestamp - b.timestamp);
    const buckets = new Map<number, OhlcPoint>();

    let prevClose = sorted.length > 0 ? Math.max(sorted[0].spotPriceAnchor * mult, 1e-12) : currentVal;

    // Seed launch candle if no swaps at launch bucket
    const launchBucket = Math.floor(launchSec / step) * step;
    if (sorted.length === 0) {
      const endBucket = Math.floor(nowSec / step) * step;
      const startBucket = Math.max(launchBucket, endBucket - step * 24);
      for (let t = startBucket; t <= endBucket; t += step) {
        buckets.set(t, {
          time: t as UTCTimestamp,
          open: currentVal,
          high: currentVal,
          low: currentVal,
          close: currentVal,
          volume: 0,
        });
      }
      return Array.from(buckets.values()).sort((a, b) => a.time - b.time);
    }

    for (const s of sorted) {
      const b = Math.floor(s.timestamp / step) * step;
      const val = Math.max(s.spotPriceAnchor * mult, 1e-12);
      const vol = inAnchor ? s.anchorAmount : s.anchorAmount * anchorPriceUsd;
      const existing = buckets.get(b);
      if (!existing) {
        buckets.set(b, {
          time: b as UTCTimestamp,
          open: prevClose,
          high: Math.max(prevClose, val),
          low: Math.min(prevClose, val),
          close: val,
          volume: vol,
        });
      } else {
        existing.high = Math.max(existing.high, val);
        existing.low = Math.min(existing.low, val);
        existing.close = val;
        existing.volume += vol;
      }
      prevClose = val;
    }

    // Ensure current live bucket is plotted
    const nowBucket = Math.floor(nowSec / step) * step;
    const lastExisting = buckets.get(nowBucket);
    if (!lastExisting) {
      buckets.set(nowBucket, {
        time: nowBucket as UTCTimestamp,
        open: prevClose,
        high: Math.max(prevClose, currentVal),
        low: Math.min(prevClose, currentVal),
        close: currentVal,
        volume: 0,
      });
    } else {
      lastExisting.high = Math.max(lastExisting.high, currentVal);
      lastExisting.low = Math.min(lastExisting.low, currentVal);
      lastExisting.close = currentVal;
    }

    return Array.from(buckets.values()).sort((a, b) => a.time - b.time);
  }, [swapLogs, interval, mode, inAnchor, anchorPriceUsd, totalSupply, currentSpotAnchor, createdAt]);

  const activePoint = hovered ?? candles[candles.length - 1] ?? null;
  const pctChange =
    activePoint && activePoint.open > 0
      ? ((activePoint.close - activePoint.open) / activePoint.open) * 100
      : 0;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height: 320,
      layout: {
        background: { type: ColorType.Solid, color: "#FFFFFF" },
        textColor: "#6B7280",
        fontFamily: "'JetBrains Mono', ui-monospace, monospace",
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: "#F1F3F6" },
        horzLines: { color: "#F1F3F6" },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "#9CA3AF", width: 1, style: 3, labelBackgroundColor: "#0B0D12" },
        horzLine: { color: "#9CA3AF", width: 1, style: 3, labelBackgroundColor: "#0B0D12" },
      },
      rightPriceScale: {
        borderColor: "#E6E7EC",
        scaleMargins: { top: 0.12, bottom: 0.24 },
      },
      timeScale: {
        borderColor: "#E6E7EC",
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 4,
        barSpacing: 12,
      },
    });
    chartRef.current = chart;

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#059669",
      downColor: "#DC2626",
      borderUpColor: "#059669",
      borderDownColor: "#DC2626",
      wickUpColor: "#059669",
      wickDownColor: "#DC2626",
      priceFormat: {
        type: "custom",
        minMove: mode === "mcap" ? 0.01 : 0.00000001,
        formatter: (price: number) => formatAxisVal(price, mode, inAnchor, pairTicker),
      },
    });

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "vol",
    });

    chart.priceScale("vol").applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });

    candleSeries.setData(
      candles.map((c) => ({
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    volumeSeries.setData(
      candles.map((c) => ({
        time: c.time,
        value: c.volume,
        color: c.close >= c.open ? "rgba(5, 150, 105, 0.28)" : "rgba(220, 38, 38, 0.26)",
      }))
    );

    chart.timeScale().fitContent();

    const candleMap = new Map(candles.map((c) => [c.time, c]));
    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        setHovered(null);
        return;
      }
      const found = candleMap.get(param.time as UTCTimestamp) ?? null;
      setHovered(found);
    });

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          chart.applyOptions({ width: Math.floor(entry.contentRect.width) });
        }
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, mode, inAnchor, pairTicker]);

  return (
    <section className="lg:col-span-3 swiss-card rounded-3xl p-5 flex flex-col justify-between">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0F1F4]">
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#F3F4F6]">
            {(["1m", "5m", "15m", "1h", "4h"] as CandleInterval[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setInterval(k)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold font-mono transition ${
                  interval === k ? "bg-white text-[#0B0D12] shadow-2xs" : "text-[#6B7280] hover:text-[#0B0D12]"
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#F3F4F6]">
            {(["mcap", "price"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase transition ${
                  mode === m ? "bg-white text-[#0B0D12] shadow-2xs" : "text-[#6B7280] hover:text-[#0B0D12]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setInAnchor((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition ${
            inAnchor
              ? "bg-emerald-50 border-emerald-300 text-emerald-800"
              : "bg-white border-[#E2E4EA] text-[#525866] hover:text-[#0B0D12]"
          }`}
        >
          <StockBadge symbol={anchorSymbol} size="xs" />
          {inAnchor ? pairTicker : "USD"}
        </button>
      </div>

      {/* Live OHLCV Legend Bar */}
      {activePoint && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-[11px] font-mono text-[#6B7280]">
          <span className="font-semibold text-[#0B0D12]">
            ${symbol}/{pairTicker}
          </span>
          <span>
            O <strong className="text-[#0B0D12]">{formatAxisVal(activePoint.open, mode, inAnchor, pairTicker)}</strong>
          </span>
          <span>
            H <strong className="text-emerald-700">{formatAxisVal(activePoint.high, mode, inAnchor, pairTicker)}</strong>
          </span>
          <span>
            L <strong className="text-red-600">{formatAxisVal(activePoint.low, mode, inAnchor, pairTicker)}</strong>
          </span>
          <span>
            C <strong className="text-[#0B0D12]">{formatAxisVal(activePoint.close, mode, inAnchor, pairTicker)}</strong>
          </span>
          <span className={pctChange >= 0 ? "text-emerald-600 font-semibold" : "text-red-600 font-semibold"}>
            {pctChange >= 0 ? "+" : ""}
            {pctChange.toFixed(2)}%
          </span>
        </div>
      )}

      {/* TradingView Lightweight Candlestick Canvas */}
      <div className="relative w-full h-[320px] rounded-xl overflow-hidden border border-[#F0F1F4]">
        <div ref={containerRef} className="w-full h-full" />
        {swapLogs.length === 0 && (
          <div className="absolute top-3 left-3 pointer-events-none">
            <span className="px-2.5 py-1 rounded-full bg-white/95 border border-[#E6E7EC] text-[10px] font-medium text-[#6B7280] shadow-2xs">
              Opening baseline · Live candles plot automatically on swaps
            </span>
          </div>
        )}
      </div>

      {/* Footer Metrics */}
      <div className="mt-3 pt-3 border-t border-[#F0F1F4] flex items-center justify-between text-xs text-[#6B7280]">
        <span>
          Volume: <strong className="text-[#0B0D12] font-mono">{formatUsd(volume24hUsd)}</strong>
        </span>
        <span>
          On-Chain Swaps: <strong className="text-[#0B0D12] font-mono">{tradeCount}</strong>
        </span>
      </div>
    </section>
  );
}
