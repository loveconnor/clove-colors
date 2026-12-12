import { ChartNoAxesColumnIncreasing } from "honestui/icons";

// A fixed sample month keeps the chart, summaries, thumbnails and CSV in sync.
export const metrics = ["Visits", "Page views", "Signups", "Orders"] as const;
export const traffic = [
  493, 580, 526, 720, 672, 818, 743, 899, 938, 725, 804, 1061, 994, 814, 743,
  840, 1023, 1250, 1082, 1153, 1346, 1182, 1380, 1272, 1151, 1290, 1485, 1459, 1266, 1412,
].map((visits, i) => ({
  date: `2026-11-${String(i + 1).padStart(2, "0")}`,
  values: [visits, Math.round(visits * (2.3 + (i * 7 % 9) / 10)),
    Math.round(visits / 15) + i * 7 % 20, Math.round(visits / 34) + i * 3 % 11],
}));

export const formatNumber = (value: number) => value.toLocaleString("en-US");
export const shortDate = (iso: string) => `Nov ${Number(iso.slice(-2))}`;

export function report(days: number) {
  const rows = traffic.slice(-days);
  const series = metrics.map((label, i) => {
    const values = rows.map(row => row.values[i]);
    const total = values.reduce((a, b) => a + b, 0);
    const max = Math.max(...values);
    const unit = 10 ** Math.floor(Math.log10(max / 4));
    const ceiling = Math.ceil(max / (4 * unit)) * 4 * unit;
    return { label, values, total, ceiling };
  });
  return { rows, series };
}

export function Trend({ values, ceiling }: { values: number[]; ceiling: number }) {
  const step = 1000 / (values.length - 1);
  const heights = values.map(value => 240 - value / ceiling * 240);
  const line = heights.reduce((path, y, i) => {
    if (!i) return `M0 ${y}`;
    const x = i * step;
    return `${path} C${x - .6 * step} ${heights[i-1]} ${x - .4 * step} ${y} ${x} ${y}`;
  }, "");
  return (
    <svg viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true" className="traffic-line">
      <path d={line + "V240H0Z"} fill="currentColor" fillOpacity=".08"/>
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
    </svg>
  );
}

export function GaugeMark() {
  return <ChartNoAxesColumnIncreasing aria-hidden="true" strokeWidth={4}/>;
}
