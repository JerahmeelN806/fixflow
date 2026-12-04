import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  ChartColumn,
  ChartNoAxesCombined,
  ContactRound,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  Action,
  EmptyState,
  Notice,
  Panel,
  Select,
  Skeleton,
} from "../../components/workspace-ui";
import { customerList, errorMessage } from "./data";

const week = 7 * 86_400_000;
const ranges = [4, 8, 12] as const;
const dateLabel = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
type Range = (typeof ranges)[number];
type ChartStyle = "area" | "bars";

function ActivitySeries({
  counts,
  labels,
  style,
  percentage,
}: {
  counts: number[];
  labels: string[];
  style: ChartStyle;
  percentage: number;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  const [active, setActive] = useState<number>();
  const [hovered, setHovered] = useState<number>();
  const selected = hovered ?? active;
  const max = Math.max(1, ...counts);
  const points = counts.map((count, i) => ({
    x: (i + 0.5) * (539 / 4),
    y: 122 - (count / max) * 88,
  }));
  const line = points.reduce((d, point, i) => {
    if (!i) return `M${point.x} ${point.y}`;
    const previous = points[i - 1];
    const mid = (point.x + previous.x) / 2;
    return `${d} C${mid} ${previous.y},${mid} ${point.y},${point.x} ${point.y}`;
  }, "");
  const fill = `${line} L${points[3].x} 122 H${points[0].x} Z`;
  const duration = reduced ? 0 : 0.34;
  const wholePeriod = counts.reduce((sum, count) => sum + count, 0);
  const tip = (index: number) =>
    `Through ${labels[index]}: ${counts[index]} new ${counts[index] === 1 ? "customer" : "customers"}`;

  return (
    <div className="workspace-chart-content">
      <div className="activity-chart-summary">
        <p>
          <strong>{wholePeriod.toLocaleString()}</strong> new customers in this
          period
        </p>
        <div
          className="activity-ring"
          title={`${percentage}% of the current customer directory was added in this period`}
        >
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="12" />
            <motion.circle
              cx="16"
              cy="16"
              r="12"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: percentage / 100 }}
              transition={{ duration }}
              transform="rotate(-90 16 16)"
            />
          </svg>
          <span>
            <strong>{percentage}%</strong> of directory
          </span>
        </div>
      </div>
      <div className="activity-chart-plot">
        <svg
          className="activity-series"
          viewBox="0 0 539 139"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={id} x2="0" y2="1">
              <stop className="activity-gradient-top" />
              <stop offset="1" className="activity-gradient-bottom" />
            </linearGradient>
          </defs>
          <path
            className="activity-grid"
            d="M0 34H539M0 64H539M0 93H539M0 122H539"
          />
          {style === "area" ? (
            <>
              <motion.path
                fill={`url(#${id})`}
                d={fill}
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1, d: fill }}
                transition={{ duration }}
              />
              <motion.path
                className="activity-line"
                d={line}
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1, d: line }}
                transition={{
                  duration: reduced ? 0 : 0.56,
                  delay: reduced ? 0 : 0.17,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </>
          ) : (
            points.map(({ x, y }, i) => (
              <motion.rect
                className="activity-bar"
                key={i}
                x={x - 22}
                width="44"
                rx="5"
                initial={reduced ? false : { y: 121, height: 1 }}
                animate={{ y: Math.min(y, 121), height: Math.max(1, 122 - y) }}
                transition={{ duration, delay: reduced ? 0 : i * 0.035 }}
              />
            ))
          )}
          {selected !== undefined && (
            <g className="activity-marker">
              <path d={`M${points[selected].x} 9V122`} />
              <circle cx={points[selected].x} cy={points[selected].y} r="5" />
            </g>
          )}
        </svg>
        {selected !== undefined && (
          <span className="activity-chart-tooltip" aria-hidden="true">
            {tip(selected)}
          </span>
        )}
      </div>
      <div
        className="workspace-chart-labels"
        aria-label="Customer activity data points"
      >
        {labels.map((label, index) => (
          <button
            key={index}
            type="button"
            aria-label={tip(index)}
            aria-pressed={active === index}
            onClick={() => setActive(active === index ? undefined : index)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setActive(undefined);
                setHovered(undefined);
              }
            }}
            onFocus={() => setHovered(index)}
            onBlur={() => setHovered(undefined)}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(undefined)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CustomerActivity({
  businessId,
  total,
}: {
  businessId: string;
  total: number;
}) {
  const [range, setRange] = useState<Range>(4);
  const [style, setStyle] = useState<ChartStyle>("area");
  const query = useQuery({
    ...customerList(businessId, 1, "", "createdAt", "desc", 100),
    enabled: total > 0,
  });
  const day = new Date();
  day.setHours(24, 0, 0, 0);
  const end = day.getTime();
  const start = end - range * week;
  const group = (end - start) / 4;
  const oldest = query.data?.items.at(-1);
  const complete = Boolean(
    query.data &&
    (query.data.meta.total <= query.data.items.length ||
      (oldest && Date.parse(oldest.createdAt) < start)),
  );
  const counts = [0, 0, 0, 0];
  for (const customer of query.data?.items ?? []) {
    const index = Math.floor((Date.parse(customer.createdAt) - start) / group);
    if (index >= 0 && index < counts.length) counts[index]++;
  }
  const count = counts.reduce((sum, value) => sum + value, 0);
  const percentage = total
    ? Math.min(100, Math.round((count / total) * 100))
    : 0;
  const labels = counts.map((_, i) =>
    dateLabel.format(new Date(start + group * (i + 1) - 1)),
  );

  return (
    <Panel className="workspace-chart">
      <div className="workspace-panel-header activity-header">
        <div>
          <h2>Customer activity</h2>
          <p>New records added to your customer directory</p>
        </div>
        <div className="activity-controls">
          <span className="activity-range">
            <CalendarDays size={15} aria-hidden="true" />
            <Select
              aria-label="Customer activity date range"
              value={range}
              onChange={(event) =>
                setRange(Number(event.currentTarget.value) as Range)
              }
            >
              {ranges.map((weeks) => (
                <option key={weeks} value={weeks}>
                  Last {weeks} weeks
                </option>
              ))}
            </Select>
          </span>
          <div
            className="activity-chart-switch"
            role="group"
            aria-label="Chart type"
          >
            <button
              type="button"
              title="Area chart"
              aria-label="Area chart"
              aria-pressed={style === "area"}
              onClick={() => setStyle("area")}
            >
              <ChartNoAxesCombined size={16} />
            </button>
            <button
              type="button"
              title="Bar chart"
              aria-label="Bar chart"
              aria-pressed={style === "bars"}
              onClick={() => setStyle("bars")}
            >
              <ChartColumn size={16} />
            </button>
          </div>
        </div>
      </div>
      {total === 0 ? (
        <EmptyState
          icon={ContactRound}
          title="No customer activity yet"
          description="New customer records will appear here as your directory grows."
        />
      ) : query.isPending ? (
        <Skeleton rows={3} />
      ) : query.isError ? (
        <div className="ui-panel-feedback">
          <Notice>{errorMessage(query.error)}</Notice>
          <Action tone="secondary" onClick={() => void query.refetch()}>
            Try again
          </Action>
        </div>
      ) : !complete ? (
        <EmptyState
          icon={ContactRound}
          title="This range exceeds the chart’s record limit"
          description="Try a shorter range or browse your full customer directory."
        />
      ) : (
        <ActivitySeries
          counts={counts}
          labels={labels}
          style={style}
          percentage={percentage}
        />
      )}
    </Panel>
  );
}
