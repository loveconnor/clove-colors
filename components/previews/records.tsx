export const tracks = [
  { title: "Meridian", artist: "Lena Vale", seconds: 49 },
  { title: "Half Light", artist: "Oren Bell", seconds: 41 },
  { title: "Hinterland", artist: "Sora & Finn", seconds: 55 },
  { title: "Soft Focus", artist: "Ellis North", seconds: 45 },
  { title: "Low Tide", artist: "Ari Kit", seconds: 37 },
  { title: "Night Window", artist: "June Avery", seconds: 52 },
];

export const trackTime = (value: number) => `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;

// Each jacket is a two-ink print. Small covers omit the catalogue lettering.
export function Sleeve({ index, small = false }: { index: number; small?: boolean }) {
  const { title, artist } = tracks[index];
  const prints = [
    ["var(--art)", "var(--on-art)"], ["var(--secondary)", "var(--print)"],
    ["var(--print)", "var(--accent-tone)"], ["var(--ink-tone)", "var(--art)"],
    ["var(--accent-tone)", "var(--print)"], ["var(--text)", "var(--canvas)"],
  ];
  const [paper, ink] = prints[index];
  const steps = small ? 16 : 50;
  return (
    <svg viewBox="0 0 300 300" className="sleeve" aria-hidden="true">
      <rect width="300" height="300" fill={paper}/>
      <g fill="none" stroke={ink} strokeWidth={small ? 4 : 1.55} transform={small ? "translate(-30 -40) scale(1.2)" : undefined}>
        {Array.from({ length: steps }, (_, i) => {
          const t = i / steps;
          switch (index) {
            case 0: return <ellipse key={i} cx="150" cy="157" rx="118" ry={31 + t * 25} transform={`rotate(${t*180-50} 150 157)`}/>;
            case 1: return <circle key={i} cx={90 + t*126} cy="151" r={50 + Math.sin(t*Math.PI)*56}/>;
            case 2: return <path key={i} d={`M0 ${104+t*179} Q84 ${244-t*120} 150 ${115+t*79} T300 ${75+t*163}`}/>;
            case 3: return <rect key={i} x={50+t*70} y={55+t*70} width={200-t*140} height={200-t*140} transform={`rotate(${t*100} 150 155)`}/>;
            case 4: return <ellipse key={i} cx="150" cy={72 + t*160} rx={50 + Math.cos(t*6.28)*40} ry="38" transform="rotate(25 150 150)"/>;
            default: return <path key={i} d={`M${30+t*240} 45 C${250-t*140} 130 ${30+t*140} 190 ${270-t*240} 265`}/>;
          }
        })}
      </g>
      {!small && <g fill={ink} fontSize="10" fontWeight="600" letterSpacing="-.2">
        <text x="14" y="22" fontSize="16" letterSpacing="-.7">{title}</text>
        <text x="285" y="22" textAnchor="end">SA—0{index+1}</text>
        <text x="14" y="285">{artist}</text>
        <text x="285" y="285" textAnchor="end">STEREO</text>
      </g>}
    </svg>
  );
}

export function RecordArt({ index }: { index: number }) {
  return (
    <div className="record-art" aria-hidden="true">
      <svg className="vinyl" viewBox="0 0 300 300">
        <circle cx="150" cy="150" r="149" fill="#171717"/>
        {Array.from({ length: 26 }, (_, i) =>
          <circle key={i} cx="150" cy="150" r={144-i*3.4} fill="none" stroke="#fff" strokeOpacity={i%5 ? ".115" : ".23"}/>)}
        <circle cx="150" cy="150" r="51" fill="var(--print)"/>
        <path d="M99 150a51 51 0 0 1 102 0" fill="var(--art)"/>
        <circle cx="150" cy="150" r="5" fill="#171717"/>
      </svg>
      <Sleeve index={index}/>
    </div>
  );
}
