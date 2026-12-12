import { useRef, useState } from "react";
import { AudioLines, Disc3, ListMusic, Heart, Pause, Play, Repeat1, SkipBack, SkipForward, Volume2, VolumeX } from "honestui/icons";
import { Button } from "../ui/button";
import { RecordArt, Sleeve, tracks, trackTime } from "./records";

const src = (index: number) => `/previews/side-a-${index + 1}.mp3`;

function AudioSlider({ label, value, duration, onChange }: {
  label: string;
  value: number;
  duration?: number;
  onChange: (value: number) => void;
}) {
  const max = duration ?? 1;
  const percentage = Math.min(value / max, 1) * 100;
  return (
    <span className="audio-slider">
      <span aria-hidden="true" style={{ width: percentage + "%" }}/>
      <input type="range" aria-label={label} min={0} max={max} step={duration ? .1 : .01}
        value={value} aria-valuetext={duration ? trackTime(value) : Math.round(percentage) + "%"}
        onChange={event => onChange(Number(event.target.value))}/>
    </span>
  );
}

export function Music({ start }: { start: number }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(start);
  const [showLibrary, setShowLibrary] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [volume, setVolume] = useState(1);
  const lastVolume = useRef(1);
  const [liked, setLiked] = useState<number[]>([]);
  const [filtered, setFiltered] = useState(false);
  const [failed, setFailed] = useState(false);
  const current = tracks[index];
  const queue = tracks.map((_, i) => i).filter(i => !filtered || liked.includes(i));

  async function play(next: number) {
    const player = audio.current;
    if (!player) return;
    setFailed(false);
    if (next !== index || player.error) {
      setElapsed(0);
      setIndex(next);
      player.src = src(next);
    }
    try {
      await player.play();
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") setFailed(true);
    }
  }

  function move(direction: number) {
    if (!queue.length) return;
    const pos = queue.indexOf(index);
    const next = pos < 0 ? 0 : (pos + direction + queue.length) % queue.length;
    if (queue[next] === index && audio.current) audio.current.currentTime = 0;
    void play(queue[next]);
  }

  function toggle(i: number) {
    if (i === index && playing) audio.current?.pause();
    else void play(i);
  }

  function adjustVolume(value: number) {
    if (value) lastVolume.current = value;
    if (audio.current) audio.current.volume = value;
    setVolume(value);
  }

  return (
    <div className="side-a" data-library={showLibrary}>
      <audio ref={audio} src={src(start)} preload="none" loop={loop}
        onTimeUpdate={event => setElapsed(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => setFailed(true)} onEnded={() => {
          const next = queue.indexOf(index) + 1;
          if (next && next < queue.length) void play(queue[next]);
        }}/>
      <header>
        <h1><AudioLines aria-hidden="true"/>Side A</h1>
        <Button className="library-toggle" variant="outline" aria-pressed={showLibrary}
          onClick={() => setShowLibrary(!showLibrary)}>
          {showLibrary ? <><Disc3 aria-hidden="true"/>Player</> : <><ListMusic aria-hidden="true"/>Tracks</>}
        </Button>
        <div className="volume">
          <Button size="icon" variant="ghost" aria-label={volume ? "Mute" : "Unmute"} onClick={() => adjustVolume(volume ? 0 : lastVolume.current)}>
            {volume ? <Volume2 aria-hidden="true"/> : <VolumeX aria-hidden="true"/>}
          </Button>
          <AudioSlider label="Volume" value={volume} onChange={adjustVolume}/>
        </div>
      </header>
      <div className="music-grid">
        <section aria-label="Now playing" className="player" data-playing={playing}>
          <RecordArt index={index}/>
          <div aria-live="polite" aria-atomic="true"><h2>{current.title}</h2><p>{current.artist}</p></div>
          <div className="seek">
            <span>{trackTime(elapsed)}</span>
            <AudioSlider label="Playback position" value={elapsed} duration={current.seconds}
              onChange={time => {
                if (audio.current) audio.current.currentTime = time;
                setElapsed(time);
              }}/>
            <span>{trackTime(current.seconds)}</span>
          </div>
          <div className="transport">
            <Button variant="ghost" size="icon-lg" aria-label="Repeat track" aria-pressed={loop} onClick={() => setLoop(!loop)}><Repeat1 aria-hidden="true"/></Button>
            <Button variant="ghost" size="icon-lg" aria-label="Previous track" disabled={!queue.length} onClick={() => move(-1)}><SkipBack aria-hidden="true"/></Button>
            <Button className="play-track" size="icon-lg" aria-label={playing ? "Pause" : "Play"} onClick={() => toggle(index)}>
              {playing ? <Pause aria-hidden="true"/> : <Play aria-hidden="true"/>}
            </Button>
            <Button variant="ghost" size="icon-lg" aria-label="Next track" disabled={!queue.length} onClick={() => move(1)}><SkipForward aria-hidden="true"/></Button>
            <Button variant="ghost" size="icon-lg" aria-label="Like current track" aria-pressed={liked.includes(index)}
              onClick={() => setLiked(liked.includes(index) ? liked.filter(i => i !== index) : [...liked, index])}><Heart aria-hidden="true"/></Button>
          </div>
          {failed && <p role="alert">Playback failed. Try another track or press play to retry.</p>}
        </section>
        <section className="track-list" aria-label="Track library">
          <div>
            <h2>{filtered ? "Liked tracks" : "Track list"}</h2>
            <Button variant="outline" aria-pressed={filtered} onClick={() => setFiltered(!filtered)}>
              <Heart aria-hidden="true"/>Liked{liked.length > 0 && ` (${liked.length})`}
            </Button>
          </div>
          {!queue.length && <p>Like a track with the heart under the player to add it here.</p>}
          <ol>
            {queue.map(i => (
              <li key={i}>
                <button type="button" aria-current={i === index ? "true" : undefined} onClick={() => toggle(i)}
                  aria-label={`${playing && index === i ? "Pause" : "Play"} ${tracks[i].title} by ${tracks[i].artist}`}>
                  <span>{i === index ? <AudioLines aria-hidden="true"/> : String(i+1).padStart(2, "0")}</span>
                  <Sleeve index={i} small/>
                  <span>{tracks[i].title}<small>{tracks[i].artist}</small></span>
                  {liked.includes(i) && <Heart aria-hidden="true" fill="currentColor"/>}
                  <span>{trackTime(tracks[i].seconds)}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
