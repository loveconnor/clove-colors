import { useState } from "react";
import { Calendar, ChartLine, ChartColumn, Download, Globe, Mail, Monitor, Search, Smartphone, Tablet, Link2 } from "honestui/icons";
import { Button } from "../ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { formatNumber, GaugeMark, metrics, report, shortDate, Trend } from "./traffic";

const daysOptions = { "7": "Last 7 days", "14": "Last 14 days", "30": "Last 30 days" };
type Report = ReturnType<typeof report>;

function downloadCsv(rows: Report["rows"]) {
  const csv = [["Date", ...metrics], ...rows.map(row => [row.date, ...row.values])].map(row => row.join(",")).join("\n");
  const link = document.createElement("a");
  link.download = `gauge-${rows.length}-days.csv`;
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function TrafficChart({ rows, series, metric }: Report & { metric: number }) {
  const { label, values, ceiling } = series[metric];
  const last = rows.length - 1;
  const [cursor, setCursor] = useState(Math.round(last * .76));
  const x = cursor / last * 100;
  const y = (1 - values[cursor] / ceiling) * 100;
  return (
    <section className="gauge-chart" aria-label={label + " by day"}>
      <div className="gauge-plot">
        {[0, 1, 2, 3, 4].map(i =>
          <div className="gauge-line" key={i} style={{ top: i * 25 + "%" }}>
            <span>{formatNumber(ceiling * (4 - i) / 4)}</span>
          </div>
        )}
        <Trend values={values} ceiling={ceiling}/>
        <div className="gauge-cursor" style={{ left: x + "%" }}>
          <i style={{ top: y + "%" }}/>
          <span className={x > 60 ? "to-left" : ""} style={{ top: `clamp(0px, ${y}% - 2rem, 100% - 4rem)` }}>
            {shortDate(rows[cursor].date)}<strong>{formatNumber(values[cursor])}</strong>
          </span>
        </div>
        <input type="range" min="0" max={last} value={cursor} aria-label={label + " by date"}
          aria-valuetext={`${shortDate(rows[cursor].date)}, ${formatNumber(values[cursor])} ${label}`}
          onPointerMove={event => {
            const rect = event.currentTarget.getBoundingClientRect();
            if (event.pointerType === "mouse" && !event.buttons) {
              setCursor(Math.max(0, Math.min(last, Math.round(last * (event.clientX - rect.left) / rect.width))));
            }
          }}
          onChange={event => setCursor(Number(event.target.value))}/>
      </div>
      <div className="gauge-dates">
        {[0, 1, 2, 3, 4].map(i => <span key={i}>{shortDate(rows[Math.round(last * i / 4)].date)}</span>)}
      </div>
    </section>
  );
}

const sources = [
  { label: "Search", icon: Search }, { label: "Direct", icon: Globe },
  { label: "Referrals", icon: Link2 }, { label: "Email", icon: Mail },
];
const devices = [
  { label: "Desktop", icon: Monitor }, { label: "Mobile", icon: Smartphone }, { label: "Tablet", icon: Tablet },
];

export function Dashboard() {
  const [reports, setReports] = useState(false);
  const [days, setDays] = useState("30");
  const [metric, setMetric] = useState(0);
  const data = report(Number(days));
  const visits = data.series[0].total;
  const shares = days === "30" ? [46, 29, 17, 8] : days === "14" ? [42, 32, 19, 7] : [39, 30, 21, 10];
  const counts = shares.map(share => Math.round(visits * share / 100));
  counts[counts.length - 1] = visits - counts.slice(0, -1).reduce((a, b) => a + b, 0);
  const mix = days === "30" ? [58, 36, 6] : days === "14" ? [52, 40, 8] : [49, 46, 5];
  return (
    <div className="gauge" data-reports={reports}>
      <header>
        <div className="gauge-brand"><GaugeMark/>Gauge</div>
        <h1>Overview</h1>
        <Button className="reports-toggle" variant="outline" aria-pressed={reports}
          onClick={() => setReports(!reports)}>
          {reports ? <><ChartLine aria-hidden="true"/>Overview</> : <><ChartColumn aria-hidden="true"/>Breakdown</>}
        </Button>
        <div className="gauge-tools">
          <Select items={daysOptions} value={days} onValueChange={value => { if (value) setDays(value); }}>
            <SelectTrigger aria-label="Date range"><Calendar aria-hidden="true"/><SelectValue/></SelectTrigger>
            <SelectContent>{Object.entries(daysOptions).map(([value, label]) =>
              <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
          </Select>
          <Button aria-label="Export CSV" onClick={() => downloadCsv(data.rows)}><Download aria-hidden="true"/>Export<span> CSV</span></Button>
        </div>
      </header>
      <div className="gauge-main">
        <div className="gauge-metrics" role="group" aria-label="Chart metric">
          {data.series.map(({ label, total, values, ceiling }, i) =>
            <button key={label} type="button" aria-pressed={metric === i} onClick={() => setMetric(i)}>
              <span>{label}</span><strong>{formatNumber(total)}</strong>
              <Trend values={values} ceiling={ceiling}/>
            </button>
          )}
        </div>
        <TrafficChart {...data} metric={metric} key={days}/>
      </div>
      <div className="gauge-reports">
        <section>
          <h2>Traffic sources<span>Visits</span></h2>
          {sources.map(({ label, icon: Icon }, i) => (
            <div className="source-row" key={label}>
              <span><Icon aria-hidden="true"/>{label}</span>
              <i><i style={{ width: shares[i] + "%" }}/></i>
              <strong>{formatNumber(counts[i])}</strong>
            </div>
          ))}
        </section>
        <section>
          <h2>Devices<span>Share of visits</span></h2>
          <div className="device-bar" aria-hidden="true">
            {mix.map((pct, i) => <i key={i} style={{ flex: pct }}/>)}
          </div>
          {devices.map(({ label, icon: Icon }, i) => (
            <div className="device-row" key={label}>
              <span><Icon aria-hidden="true"/>{label}</span>
              <strong>{mix[i]}%</strong>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
