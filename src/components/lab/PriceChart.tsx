import { useMemo, useRef, useState } from "react";
import type { PricePoint } from "../../lib/markets";
import { formatPrice } from "../../lib/markets";

const W = 600;
const H = 180;
const PAD = 8;

interface Props {
  points: PricePoint[];
  label: string;
  /** Instructions for keyboard users, appended to the accessible name. */
  keyboardHint?: string;
  dimmed?: boolean;
}

/** Single-series price line with a crosshair + tooltip; table fallback for screen readers. */
export default function PriceChart({ points, label, keyboardHint = "", dimmed }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const geo = useMemo(() => {
    if (points.length < 2) return null;
    const prices = points.map((p) => p.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const span = max - min || 1;
    const x = (i: number) => (i / (points.length - 1)) * W;
    const y = (v: number) => PAD + (1 - (v - min) / span) * (H - PAD * 2);
    const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(2)},${y(p.price).toFixed(2)}`).join("");
    return { min, max, x, y, line, area: `${line}L${W},${H}L0,${H}Z` };
  }, [points]);

  if (!geo) return <div className="h-[180px] rounded-md bg-muted/40 animate-pulse" aria-hidden />;

  const onMove = (e: React.PointerEvent) => {
    const rect = ref.current!.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setHover(Math.round(ratio * (points.length - 1)));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const last = points.length - 1;
    const step = e.shiftKey ? 8 : 1;
    const current = hover ?? last;
    const next =
      e.key === "ArrowLeft" ? Math.max(0, current - step)
      : e.key === "ArrowRight" ? Math.min(last, current + step)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : e.key === "Escape" ? null
      : undefined;
    if (next === undefined) return;
    e.preventDefault();
    setHover(next);
  };

  const hp = hover !== null ? points[hover] : null;
  const leftPct = hover !== null ? (hover / (points.length - 1)) * 100 : 0;
  const topPct = hp ? (geo.y(hp.price) / H) * 100 : 0;
  const time = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <figure className={`relative transition-opacity ${dimmed ? "opacity-50" : ""}`}>
      <div
        ref={ref}
        className="relative h-[180px] touch-none rounded-md"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
        tabIndex={0}
        role="group"
        aria-roledescription="chart"
        aria-label={`${label}. ${keyboardHint}`}
        onKeyDown={onKey}
        onFocus={() => setHover((h) => h ?? points.length - 1)}
        onBlur={() => setHover(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full text-primary" aria-hidden>
          <defs>
            <linearGradient id="price-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} className="stroke-muted-foreground/15" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={geo.area} fill="url(#price-fill)" />
          <path d={geo.line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>

        <span className="absolute right-1 top-0 text-[11px] text-muted-foreground tabular-nums">{formatPrice(geo.max)}</span>
        <span className="absolute right-1 bottom-0 text-[11px] text-muted-foreground tabular-nums">{formatPrice(geo.min)}</span>

        {hp && (
          <>
            <div className="pointer-events-none absolute inset-y-0 w-px bg-muted-foreground/40" style={{ left: `${leftPct}%` }} />
            <div
              className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-background"
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            />
            <div
              className="pointer-events-none absolute top-2 rounded-md border border-border bg-background/95 px-2 py-1 text-xs shadow-sm"
              style={leftPct > 60 ? { right: `${100 - leftPct + 1}%` } : { left: `${leftPct + 1}%` }}
            >
              <div className="text-muted-foreground">{time(hp.t)}</div>
              <div className="font-mono font-semibold tabular-nums">{formatPrice(hp.price)}</div>
            </div>
          </>
        )}
      </div>
      <figcaption className="sr-only">{label}</figcaption>
      <p className="sr-only" aria-live="polite">{hp ? `${time(hp.t)}, ${formatPrice(hp.price)}` : ""}</p>
      <div className="sr-only">
      <table>
        <caption>{label}</caption>
        <tbody>
          {points.filter((_, i) => i % 8 === 0).map((p) => (
            <tr key={p.t}>
              <td>{time(p.t)}</td>
              <td>{formatPrice(p.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
