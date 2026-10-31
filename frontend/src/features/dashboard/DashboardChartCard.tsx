import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LucideIcon } from "lucide-react";
import type { DashboardValue, DashboardWidget } from "./api";
import { colorFor } from "./dashboardColors";

export type ChartKind = "donut" | "bar" | "horizontal" | "line";

const tooltipStyle = {
  fontSize: 13,
  borderRadius: 8,
  border: "1px solid #ded6d1",
  padding: "8px 12px",
};

/* Wraps a long axis label onto several lines instead of cutting it with "..." */
function wrapLabel(text: string, maxChars: number, maxLines = 3): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(/\s+/)) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars || !current) current = next;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const rest = lines.splice(maxLines - 1).join(" ");
    lines.push(rest);
  }
  return lines;
}

type TickProps = {
  x?: string | number;
  y?: string | number;
  payload?: { value: string | number };
};

function WrappedTick({
  x = 0,
  y = 0,
  payload,
  maxChars,
}: TickProps & { maxChars: number }) {
  const px = Number(x);
  const py = Number(y);
  const lines = wrapLabel(String(payload?.value ?? ""), maxChars);
  return (
    <text x={px} y={py} textAnchor="middle" fill="#6f6469" fontSize={11}>
      {lines.map((line, index) => (
        <tspan key={index} x={px} dy={index === 0 ? 14 : 13}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

/* Horizontal "ranked" bars built in HTML so the full label always shows (wraps if long) */
function RankedBars({ values }: { values: DashboardValue[] }) {
  const max = Math.max(1, ...values.map((item) => item.count));
  return (
    <ul className="dashboard-ranked">
      {values.map((item, index) => (
        <li key={item.value}>
          <div className="dashboard-ranked-row">
            <span>{item.label}</span>
            <strong>{item.count}</strong>
          </div>
          <div className="dashboard-ranked-track">
            <i
              style={{
                width: `${(item.count / max) * 100}%`,
                background: colorFor(item, index),
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Chart({
  kind,
  values,
}: {
  kind: ChartKind;
  values: DashboardValue[];
}) {
  const data = values.map((item, index) => ({
    ...item,
    fill: colorFor(item, index),
  }));
  const total = values.reduce((sum, item) => sum + item.count, 0);

  if (kind === "horizontal") return <RankedBars values={values} />;

  if (kind === "donut") {
    return (
      <div className="dashboard-chart-box">
        <div className="dashboard-donut-wrap dashboard-donut">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                nameKey="label"
                innerRadius="62%"
                outerRadius="96%"
                paddingAngle={2}
                stroke="none"
              >
                {data.map((item) => (
                  <Cell key={item.value} fill={item.fill} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <span className="dashboard-donut-center">
            <strong>{total}</strong>
            <small>Total</small>
          </span>
        </div>
      </div>
    );
  }

  if (kind === "line") {
    return (
      <div className="dashboard-chart-box dashboard-line">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 12, right: 14, left: -16, bottom: 0 }}
          >
            <CartesianGrid
              vertical={false}
              strokeDasharray="3 3"
              stroke="#eee9e6"
            />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip contentStyle={tooltipStyle} />
            <Area
              type="monotone"
              dataKey="count"
              name="Completed"
              stroke="#8f1d35"
              strokeWidth={2.5}
              fill="#8f1d35"
              fillOpacity={0.12}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  const maxChars = values.length > 5 ? 8 : 12;
  return (
    <div className="dashboard-chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 22, right: 8, left: -22, bottom: 0 }}
        >
          <CartesianGrid
            vertical={false}
            strokeDasharray="3 3"
            stroke="#eee9e6"
          />
          <XAxis
            dataKey="label"
            interval={0}
            tickLine={false}
            axisLine={false}
            height={52}
            tick={(props) => <WrappedTick {...props} maxChars={maxChars} />}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ fill: "rgb(0 0 0 / 4%)" }}
          />
          <Bar
            dataKey="count"
            name="Count"
            radius={[5, 5, 0, 0]}
            maxBarSize={44}
            label={{
              position: "top",
              fontSize: 12,
              fontWeight: 700,
              fill: "#30272b",
            }}
          >
            {data.map((item) => (
              <Cell key={item.value} fill={item.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function DashboardChartCard({
  title,
  icon: Icon,
  widget,
  kind,
  emptyMessage,
  selected,
  onSelect,
}: {
  title: string;
  icon: LucideIcon;
  widget: DashboardWidget;
  kind: ChartKind;
  emptyMessage: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const empty = widget.values.every((item) => item.count === 0);
  /* Ranked bars and the line chart already show every label, so a legend would only repeat them */
  const showLegend =
    kind === "donut" || kind === "bar" || (empty && kind !== "line");
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      className={`dashboard-chart-card${selected ? " selected" : ""}`}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      <header>
        <div className="dashboard-chart-title">
          <div className="dashboard-chart-icon">
            <Icon />
          </div>
          <h2>{title}</h2>
        </div>
        <span>{widget.scope}</span>
      </header>
      <div className="dashboard-chart-area">
        {empty ? (
          <div className="dashboard-chart-empty">
            <i />
            <strong>{emptyMessage}</strong>
            <span>0 recorded</span>
          </div>
        ) : (
          <Chart kind={kind} values={widget.values} />
        )}
      </div>
      {showLegend && (
        <div className="dashboard-legend">
          {widget.values.map((item, index) => (
            <span key={item.value}>
              <i style={{ background: colorFor(item, index) }} />
              <span className="dashboard-legend-label">{item.label}</span>
              <strong>{item.count}</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
