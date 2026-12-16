import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  ExternalLink,
  Disc3,
  Radio,
  Music2,
  Sliders,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { CURATED_PLAYLIST, SYNTH_TRACKS } from '../../data/portfolioData';
import { CuratedBand, CuratedTrack } from '../../types/os';
import { useLanguage } from '../../i18n/LanguageContext';

interface PreviewMetadata {
  status: 'loading' | 'ready' | 'unavailable';
  previewUrl?: string;
  artworkUrl?: string;
  appleTrackUrl?: string;
}

type SynthPreset = 'warm-pad' | 'cyber-arp' | 'crystal-bell';

const BAND_FILTERS: ('ALL' | CuratedBand)[] = [
  'ALL',
  'Arctic Monkeys',
  'The Strokes',
  'Slipknot',
  'Queen',
];

function normalizeCompare(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export const MusicPlayerWindow: React.FC = () => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';

  // Mode: Official Curated Music Previews vs Offline Web Audio Y2K Synth
  const [mode, setMode] = useState<'station' | 'synth'>('station');

  // --- STATION MODE STATE ---
  const [bandFilter, setBandFilter] = useState<'ALL' | CuratedBand>('ALL');
  const [selectedTrackId, setSelectedTrackId] = useState<string>(CURATED_PLAYLIST[0].id);
  const [stationPlaying, setStationPlaying] = useState(false);
  const [stationCurrentSec, setStationCurrentSec] = useState(0);
  const [stationDurationSec, setStationDurationSec] = useState(30);
  const [volume, setVolume] = useState(0.7);
  const [muted, setMuted] = useState(false);
  const [metadataCache, setMetadataCache] = useState<Record<string, PreviewMetadata>>({});
  const [brokenArtworkIds, setBrokenArtworkIds] = useState<Record<string, boolean>>({});
  const [spectrumBars, setSpectrumBars] = useState<number[]>(() => Array(20).fill(10));

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stationPlayingRef = useRef(false);

  // --- SYNTH MODE STATE ---
  const [synthIndex, setSynthIndex] = useState(0);
  const [synthPlaying, setSynthPlaying] = useState(false);
  const [synthElapsedSec, setSynthElapsedSec] = useState(0);
  const [synthPreset, setSynthPreset] = useState<SynthPreset>(SYNTH_TRACKS[0].preset);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const stepRef = useRef(0);

  const bandCounts = useMemo(() => {
    const counts: Record<CuratedBand, number> = {
      'Arctic Monkeys': 0,
      'The Strokes': 0,
      Slipknot: 0,
      Queen: 0,
    };
    for (const tr of CURATED_PLAYLIST) {
      counts[tr.artist] += 1;
    }
    return counts;
  }, []);

  const filteredTracks = useMemo(() => {
    if (bandFilter === 'ALL') return CURATED_PLAYLIST;
    return CURATED_PLAYLIST.filter((tr) => tr.artist === bandFilter);
  }, [bandFilter]);

  const currentTrack: CuratedTrack = useMemo(() => {
    return (
      CURATED_PLAYLIST.find((tr) => tr.id === selectedTrackId) ?? CURATED_PLAYLIST[0]
    );
  }, [selectedTrackId]);

  const currentMeta: PreviewMetadata = metadataCache[currentTrack.id] ?? {
    status: 'loading',
  };

  const currentSynth = SYNTH_TRACKS[synthIndex];

  // Fetch official ~30s preview & official album cover from Apple iTunes Search API
  const fetchTrackPreview = useCallback(async (track: CuratedTrack, force = false) => {
    setMetadataCache((prev) => {
      if (!force && prev[track.id] && prev[track.id].status !== 'loading') return prev;
      return { ...prev, [track.id]: { status: 'loading' } };
    });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 7500);

    try {
      const term = encodeURIComponent(`${track.artist} ${track.title}`);
      const url = `https://itunes.apple.com/search?term=${term}&media=music&entity=song&limit=10`;
      const res = await fetch(url, { signal: controller.signal });
      window.clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const json = (await res.json()) as {
        results?: Array<{
          trackName?: string;
          artistName?: string;
          previewUrl?: string;
          artworkUrl100?: string;
          trackViewUrl?: string;
        }>;
      };

      const targetArtist = normalizeCompare(track.artist);
      const targetTitle = normalizeCompare(track.title);

      const results = json.results ?? [];
      const bestMatch =
        results.find(
          (r) =>
            r.previewUrl &&
            normalizeCompare(r.artistName ?? '').includes(targetArtist) &&
            normalizeCompare(r.trackName ?? '').includes(targetTitle)
        ) ??
        results.find(
          (r) =>
            r.previewUrl &&
            normalizeCompare(r.artistName ?? '').includes(targetArtist)
        ) ??
        results.find((r) => Boolean(r.previewUrl));

      if (bestMatch && bestMatch.previewUrl) {
        const highResArt = bestMatch.artworkUrl100
          ? bestMatch.artworkUrl100.replace('100x100bb', '300x300bb')
          : undefined;

        setMetadataCache((prev) => ({
          ...prev,
          [track.id]: {
            status: 'ready',
            previewUrl: bestMatch.previewUrl,
            artworkUrl: highResArt,
            appleTrackUrl: bestMatch.trackViewUrl || track.appleMusicSearchUrl,
          },
        }));
      } else {
        setMetadataCache((prev) => ({
          ...prev,
          [track.id]: {
            status: 'unavailable',
            appleTrackUrl: track.appleMusicSearchUrl,
          },
        }));
      }
    } catch {
      window.clearTimeout(timeoutId);
      setMetadataCache((prev) => ({
        ...prev,
        [track.id]: {
          status: 'unavailable',
          appleTrackUrl: track.appleMusicSearchUrl,
        },
      }));
    }
  }, []);

  // Load metadata for selected track
  useEffect(() => {
    if (!metadataCache[currentTrack.id]) {
      fetchTrackPreview(currentTrack);
    }
  }, [currentTrack, metadataCache, fetchTrackPreview]);

  // Keep audio element volume synchronized
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  // Synchronize HTML5 audio playback when track or play state changes
  useEffect(() => {
    stationPlayingRef.current = stationPlaying;
    const audio = audioRef.current;
    if (!audio) return;

    if (
      mode !== 'station' ||
      !stationPlaying ||
      currentMeta.status !== 'ready' ||
      !currentMeta.previewUrl
    ) {
      audio.pause();
      return;
    }

    if (audio.src !== currentMeta.previewUrl) {
      audio.pause();
      audio.src = currentMeta.previewUrl;
      audio.load();
      audio.currentTime = 0;
    }

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((err: unknown) => {
        if (
          err &&
          typeof err === 'object' &&
          'name' in err &&
          (err as { name?: string }).name === 'AbortError'
        ) {
          return;
        }
        setStationPlaying(false);
      });
    }
  }, [mode, stationPlaying, currentMeta]);

  // Animated Spectrum Visualizer for Station Mode (active only while real audio is playing)
  useEffect(() => {
    if (mode !== 'station' || !stationPlaying || currentMeta.status !== 'ready') {
      if (mode === 'station') {
        setSpectrumBars(Array(20).fill(8));
      }
      return;
    }

    let rafId = 0;
    let phase = 0;
    const renderBars = () => {
      phase += 0.14;
      const level = muted ? 0.12 : Math.max(0.25, volume);
      const next = Array.from({ length: 20 }, (_, i) => {
        const wave1 = Math.sin(phase + i * 0.45);
        const wave2 = Math.cos(phase * 1.6 - i * 0.3);
        const envelope = 1 - Math.abs(i - 9.5) / 14;
        const height = Math.round(
          10 + Math.abs(wave1 * 0.6 + wave2 * 0.4) * 78 * envelope * level
        );
        return Math.min(96, Math.max(10, height));
      });
      setSpectrumBars(next);
      rafId = window.requestAnimationFrame(renderBars);
    };

    rafId = window.requestAnimationFrame(renderBars);
    return () => window.cancelAnimationFrame(rafId);
  }, [mode, stationPlaying, currentMeta.status, muted, volume]);

  // --- SYNTHESIZER ENGINE (100% OFFLINE WEB AUDIO API) ---
  useEffect(() => {
    if (mode !== 'synth' || !synthPlaying) {
      if (mode === 'synth') {
        setSpectrumBars(Array(20).fill(8));
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    if (!analyserRef.current) {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.8;
      analyser.connect(ctx.destination);
      analyserRef.current = analyser;
    }

    const analyser = analyserRef.current;
    const beatMs = Math.round((60 / currentSynth.bpm) * 1000);

    const playStep = () => {
      const freq = currentSynth.notes[stepRef.current % currentSynth.notes.length];
      stepRef.current += 1;

      const now = ctx.currentTime;
      const effectiveVol = muted ? 0 : volume;
      if (effectiveVol <= 0.001) return;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(
        synthPreset === 'cyber-arp' ? 1850 : synthPreset === 'crystal-bell' ? 2800 : 1150,
        now
      );
      filter.Q.setValueAtTime(synthPreset === 'cyber-arp' ? 4.5 : 1.5, now);

      const masterGain = ctx.createGain();
      const peak = effectiveVol * (synthPreset === 'warm-pad' ? 0.14 : 0.16);
      const attack = synthPreset === 'warm-pad' ? 0.12 : 0.025;
      const releaseSec = (beatMs / 1000) * (synthPreset === 'warm-pad' ? 1.35 : 0.92);

      masterGain.gain.setValueAtTime(0.0008, now);
      masterGain.gain.linearRampToValueAtTime(peak, now + attack);
      masterGain.gain.exponentialRampToValueAtTime(0.0008, now + releaseSec);

      const osc1 = ctx.createOscillator();
      osc1.type =
        synthPreset === 'cyber-arp'
          ? 'sawtooth'
          : synthPreset === 'crystal-bell'
            ? 'sine'
            : 'triangle';
      osc1.frequency.setValueAtTime(freq, now);

      const osc2 = ctx.createOscillator();
      osc2.type = synthPreset === 'crystal-bell' ? 'triangle' : 'sine';
      osc2.frequency.setValueAtTime(
        synthPreset === 'crystal-bell' ? freq * 2 : freq * 0.5,
        now
      );
      osc2.detune.setValueAtTime(7, now);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.45, now);

      osc1.connect(filter);
      osc2.connect(subGain);
      subGain.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(analyser);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + releaseSec + 0.04);
      osc2.stop(now + releaseSec + 0.04);
    };

    playStep();
    const noteTimer = window.setInterval(playStep, beatMs);

    const secTimer = window.setInterval(() => {
      setSynthElapsedSec((prev) => {
        if (prev + 1 >= currentSynth.durationSec) {
          setSynthIndex((i) => {
            const nextIdx = (i + 1) % SYNTH_TRACKS.length;
            setSynthPreset(SYNTH_TRACKS[nextIdx].preset);
            return nextIdx;
          });
          return 0;
        }
        return prev + 1;
      });
    }, 1000);

    let rafId = 0;
    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const updateAnalyser = () => {
      analyser.getByteFrequencyData(freqData);
      const bars = Array.from({ length: 20 }, (_, i) => {
        const bin = Math.min(freqData.length - 1, Math.floor((i / 20) * 18));
        const val = freqData[bin] ?? 0;
        return Math.max(8, Math.min(96, Math.round((val / 255) * 95)));
      });
      setSpectrumBars(bars);
      rafId = window.requestAnimationFrame(updateAnalyser);
    };
    rafId = window.requestAnimationFrame(updateAnalyser);

    return () => {
      window.clearInterval(noteTimer);
      window.clearInterval(secTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [mode, synthPlaying, currentSynth, synthPreset, volume, muted]);

  const handleSelectStationTrack = (track: CuratedTrack, autoPlay = true) => {
    setSelectedTrackId(track.id);
    setStationCurrentSec(0);
    setStationPlaying(autoPlay);
  };

  const handleBandFilterChange = (band: 'ALL' | CuratedBand) => {
    setBandFilter(band);
    if (band !== 'ALL' && currentTrack.artist !== band) {
      const firstOfBand = CURATED_PLAYLIST.find((tr) => tr.artist === band);
      if (firstOfBand) {
        setSelectedTrackId(firstOfBand.id);
        setStationCurrentSec(0);
      }
    }
  };

  const handleStationStep = (dir: -1 | 1) => {
    const list = filteredTracks.length > 0 ? filteredTracks : CURATED_PLAYLIST;
    const idx = list.findIndex((tr) => tr.id === currentTrack.id);
    const safeIdx = idx === -1 ? 0 : idx;
    const nextIdx = (safeIdx + dir + list.length) % list.length;
    handleSelectStationTrack(list[nextIdx], stationPlaying);
  };

  const formatSec = (sec: number) => {
    const clean = Math.max(0, Math.floor(sec));
    const m = Math.floor(clean / 60);
    const s = clean % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Hidden native HTML5 audio element for official ~30s previews */}
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={(e) => {
          setStationCurrentSec(e.currentTarget.currentTime || 0);
        }}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setStationDurationSec(d);
          } else {
            setStationDurationSec(30);
          }
        }}
        onEnded={() => {
          setStationPlaying(false);
          setStationCurrentSec(0);
        }}
        onError={() => {
          setStationPlaying(false);
          setMetadataCache((prev) => ({
            ...prev,
            [currentTrack.id]: {
              ...prev[currentTrack.id],
              status: 'unavailable',
              appleTrackUrl: currentTrack.appleMusicSearchUrl,
            },
          }));
        }}
      />

      {/* Y2K / Windows XP Metallic Media Player Chassis */}
      <div
        style={{
          borderRadius: 10,
          padding: 15,
          background: 'linear-gradient(180deg, #0b2c6b 0%, #07193d 52%, #0e2447 100%)',
          border: '2px solid #8ebeff',
          color: '#ffffff',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35)',
        }}
      >
        {/* Top Deck Header & Mode Switcher */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7 }}>
              <Music2 size={18} color="#7cc4ff" />
              <span>{t.music.headerTitle}</span>
            </div>
            <div style={{ fontSize: 11.5, color: '#9ec5fa' }}>{t.music.headerSubtitle}</div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn-xp-chrome"
              style={{
                padding: '5px 11px',
                fontSize: 12,
                background: mode === 'station' ? '#ffffff' : 'rgba(255,255,255,0.75)',
                borderColor: mode === 'station' ? '#072254' : '#8fb3e6',
              }}
              onClick={() => {
                setSynthPlaying(false);
                setMode('station');
              }}
            >
              <Radio size={14} />
              {t.music.modeSpotify}
            </button>
            <button
              type="button"
              className="btn-xp-chrome"
              style={{
                padding: '5px 11px',
                fontSize: 12,
                background: mode === 'synth' ? '#ffffff' : 'rgba(255,255,255,0.75)',
                borderColor: mode === 'synth' ? '#072254' : '#8fb3e6',
              }}
              onClick={() => {
                setStationPlaying(false);
                setMode('synth');
              }}
            >
              <Disc3 size={14} />
              {t.music.modeSynth}
            </button>
          </div>
        </div>

        {mode === 'station' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Now Playing LCD + Album Cover + Spectrum Visualizer */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 14,
                padding: 12,
                borderRadius: 8,
                background: 'linear-gradient(180deg, #030b1c 0%, #071836 100%)',
                border: '1px solid #3c75c9',
              }}
            >
              {/* Official Album Artwork or Styled Vinyl Jewel Case */}
              <div
                style={{
                  width: 82,
                  height: 82,
                  borderRadius: 8,
                  background: `linear-gradient(135deg, ${currentTrack.accentColor} 0%, #091d42 100%)`,
                  border: '1.5px solid #9cc7ff',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  position: 'relative',
                }}
              >
                {currentMeta.artworkUrl && !brokenArtworkIds[currentTrack.id] ? (
                  <img
                    src={currentMeta.artworkUrl}
                    alt={`${currentTrack.album} cover`}
                    onError={() =>
                      setBrokenArtworkIds((prev) => ({ ...prev, [currentTrack.id]: true }))
                    }
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <Disc3
                    size={40}
                    color="#dcebff"
                    style={{
                      transform: stationPlaying ? 'rotate(360deg)' : 'none',
                      transition: 'transform 3s linear',
                    }}
                  />
                )}
              </div>

              {/* Track Info & Preview Status */}
              <div style={{ flex: 1, minWidth: 200 }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 999,
                    marginBottom: 5,
                    background:
                      currentMeta.status === 'ready'
                        ? 'rgba(34, 197, 94, 0.2)'
                        : currentMeta.status === 'loading'
                          ? 'rgba(59, 130, 246, 0.25)'
                          : 'rgba(245, 158, 11, 0.22)',
                    color:
                      currentMeta.status === 'ready'
                        ? '#86efac'
                        : currentMeta.status === 'loading'
                          ? '#93c5fd'
                          : '#fcd34d',
                  }}
                >
                  {currentMeta.status === 'loading' && <Loader2 size={11} />}
                  {currentMeta.status === 'unavailable' && <AlertCircle size={11} />}
                  <span>
                    {currentMeta.status === 'ready'
                      ? isPt
                        ? 'Prévia Oficial de ~30s Disponível'
                        : 'Official ~30s Preview Ready'
                      : currentMeta.status === 'loading'
                        ? isPt
                          ? 'Buscando prévia oficial...'
                          : 'Fetching official preview...'
                        : isPt
                          ? 'Prévia indisponível — Ouça nas plataformas oficiais'
                          : 'Preview unavailable — Listen on official platforms'}
                  </span>
                  {currentMeta.status === 'unavailable' && (
                    <button
                      type="button"
                      onClick={() => fetchTrackPreview(currentTrack, true)}
                      style={{
                        marginLeft: 4,
                        padding: '1px 6px',
                        borderRadius: 4,
                        border: '1px solid rgba(252, 211, 77, 0.55)',
                        background: 'rgba(245, 158, 11, 0.2)',
                        color: '#fef08a',
                        fontSize: 10,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {isPt ? 'Tentar novamente' : 'Retry'}
                    </button>
                  )}
                </div>

                <div style={{ fontSize: 16, fontWeight: 800, color: '#7cc4ff' }}>
                  {currentTrack.title}
                </div>
                <div style={{ fontSize: 12.5, color: '#e2efff' }}>
                  <strong>{currentTrack.artist}</strong> · {currentTrack.album} ({currentTrack.year})
                </div>

                <div
                  style={{
                    marginTop: 5,
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11.5,
                    color: '#7ee787',
                  }}
                >
                  {currentMeta.status === 'ready'
                    ? `${formatSec(stationCurrentSec)} / ${formatSec(stationDurationSec)} (Preview) · Full: ${currentTrack.durationLabel}`
                    : `${isPt ? 'Duração completa:' : 'Full track:'} ${currentTrack.durationLabel}`}
                </div>
              </div>

              {/* Animated Audio Spectrum Visualizer */}
              <div
                aria-label="Audio spectrum visualizer"
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 2.5,
                  height: 54,
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: '#020814',
                  border: '1px solid #234985',
                }}
              >
                {spectrumBars.map((barH, idx) => (
                  <div
                    key={idx}
                    style={{
                      width: 3.5,
                      height: `${barH}%`,
                      borderRadius: 2,
                      background:
                        barH > 72
                          ? '#38bdf8'
                          : barH > 40
                            ? '#2589ff'
                            : '#1d4ed8',
                      transition: 'height 90ms linear',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Dedicated Error Fallback Notice when Preview is Unavailable */}
            {currentMeta.status === 'unavailable' && (
              <div
                role="status"
                style={{
                  padding: '9px 12px',
                  borderRadius: 7,
                  background: 'rgba(245, 158, 11, 0.16)',
                  border: '1px solid rgba(252, 211, 77, 0.45)',
                  color: '#fef3c7',
                  fontSize: 12,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span>
                  {isPt
                    ? `A prévia de áudio de "${currentTrack.title}" não está disponível no momento. Ouça a faixa completa nas plataformas oficiais:`
                    : `Audio preview for "${currentTrack.title}" is currently unavailable. Listen to the full track on official platforms:`}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <a
                    href={currentTrack.spotifySearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-xp-chrome"
                    style={{ textDecoration: 'none', padding: '4px 10px', fontSize: 11.5 }}
                  >
                    <ExternalLink size={12} />
                    Spotify
                  </a>
                  <a
                    href={currentMeta.appleTrackUrl || currentTrack.appleMusicSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-xp-chrome"
                    style={{ textDecoration: 'none', padding: '4px 10px', fontSize: 11.5 }}
                  >
                    <ExternalLink size={12} />
                    Apple Music
                  </a>
                </div>
              </div>
            )}

            {/* Interactive Progress Bar */}
            <input
              type="range"
              min={0}
              max={stationDurationSec || 30}
              step={0.1}
              value={Math.min(stationCurrentSec, stationDurationSec || 30)}
              disabled={currentMeta.status !== 'ready'}
              onChange={(e) => {
                const nextTime = Number(e.target.value);
                setStationCurrentSec(nextTime);
                if (audioRef.current) {
                  audioRef.current.currentTime = nextTime;
                }
              }}
              aria-label="Audio preview seek bar"
              style={{ width: '100%' }}
            />

            {/* Transport Controls + Volume + Official Platform Links */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <button
                  type="button"
                  className="btn-xp-chrome"
                  onClick={() => handleStationStep(-1)}
                  aria-label="Previous song"
                >
                  <SkipBack size={15} />
                </button>

                <button
                  type="button"
                  className="btn-xp-primary"
                  disabled={currentMeta.status === 'unavailable'}
                  onClick={() => setStationPlaying((p) => !p)}
                  aria-label={stationPlaying ? 'Pause' : 'Play'}
                >
                  {stationPlaying ? <Pause size={15} /> : <Play size={15} />}
                  {stationPlaying ? 'Pause' : isPt ? 'Ouvir Prévia' : 'Play Preview'}
                </button>

                <button
                  type="button"
                  className="btn-xp-chrome"
                  onClick={() => handleStationStep(1)}
                  aria-label="Next song"
                >
                  <SkipForward size={15} />
                </button>

                <button
                  type="button"
                  className="btn-xp-chrome"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  style={{ padding: '6px 8px' }}
                >
                  {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </button>

                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    setMuted(false);
                    setVolume(Number(e.target.value));
                  }}
                  aria-label="Volume"
                  style={{ width: 82 }}
                />
              </div>

              {/* Direct Official Platform Links (Spotify & Apple Music) */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                <a
                  href={currentTrack.spotifySearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-xp-chrome"
                  style={{ textDecoration: 'none', padding: '6px 11px', fontSize: 12 }}
                >
                  <ExternalLink size={13} />
                  {t.music.openSpotify}
                </a>
                <a
                  href={currentMeta.appleTrackUrl || currentTrack.appleMusicSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-xp-chrome"
                  style={{ textDecoration: 'none', padding: '6px 11px', fontSize: 12 }}
                >
                  <ExternalLink size={13} />
                  Apple Music
                </a>
              </div>
            </div>

            {/* Band Filter Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingTop: 4 }}>
              {BAND_FILTERS.map((band) => (
                <button
                  key={band}
                  type="button"
                  onClick={() => handleBandFilterChange(band)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    border:
                      bandFilter === band
                        ? '1px solid #93c5fd'
                        : '1px solid rgba(255,255,255,0.2)',
                    background:
                      bandFilter === band
                        ? 'rgba(37, 137, 255, 0.5)'
                        : 'rgba(255,255,255,0.08)',
                    color: '#ffffff',
                  }}
                >
                  {band === 'ALL'
                    ? isPt
                      ? `Todas as Bandas (${CURATED_PLAYLIST.length})`
                      : `All Bands (${CURATED_PLAYLIST.length})`
                    : `${band} (${bandCounts[band]})`}
                </button>
              ))}
            </div>

            {/* Curated 12-Song Playlist */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                maxHeight: 230,
                overflowY: 'auto',
                paddingRight: 4,
              }}
            >
              {filteredTracks.map((tr) => {
                const isSelected = tr.id === currentTrack.id;
                const globalIndex = CURATED_PLAYLIST.findIndex((item) => item.id === tr.id) + 1;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => handleSelectStationTrack(tr, true)}
                    style={{
                      padding: '8px 11px',
                      borderRadius: 6,
                      border: isSelected
                        ? '1px solid #7cc4ff'
                        : '1px solid rgba(255,255,255,0.14)',
                      background: isSelected
                        ? 'linear-gradient(90deg, rgba(37, 137, 255, 0.45) 0%, rgba(13, 71, 171, 0.45) 100%)'
                        : 'rgba(255,255,255,0.06)',
                      color: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 12.5,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, color: isSelected ? '#ffffff' : '#e6f0ff' }}>
                        {String(globalIndex).padStart(2, '0')}. {tr.title}
                      </div>
                      <div style={{ fontSize: 11, color: '#9ec5fa' }}>
                        {tr.artist} — {tr.album} ({tr.year})
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        flexShrink: 0,
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11.5,
                        color: '#b7d7ff',
                      }}
                    >
                      {isSelected && stationPlaying && (
                        <span style={{ color: '#7ee787', fontWeight: 800 }}>
                          {isPt ? '▶ TOCANDO' : '▶ PLAYING'}
                        </span>
                      )}
                      {isSelected && !stationPlaying && (
                        <span style={{ color: '#93c5fd', fontWeight: 700 }}>
                          {isPt ? '● SELECIONADA' : '● SELECTED'}
                        </span>
                      )}
                      <span>{tr.durationLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div style={{ fontSize: 11, color: '#9ec5fa' }}>{t.music.noAutoplayNote}</div>
          </div>
        ) : (
          /* --- MODE 2: STANDALONE WEB AUDIO API Y2K SYNTHESIZER --- */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 14,
                padding: 12,
                borderRadius: 8,
                background: '#040e24',
                border: '1px solid #3c75c9',
              }}
            >
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #2589ff 0%, #0a357d 100%)',
                  border: '1px solid #b5d6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Disc3 size={36} color="#ffffff" />
              </div>

              <div style={{ flex: 1, minWidth: 190 }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#7cc4ff' }}>
                  {currentSynth.title}
                </div>
                <div style={{ fontSize: 12, color: '#d9ebff' }}>
                  {isPt ? currentSynth.descriptionPt : currentSynth.descriptionEn}
                </div>
                <div
                  style={{
                    marginTop: 5,
                    fontFamily: 'var(--font-mono)',
                    fontSize: 12,
                    color: '#7ee787',
                  }}
                >
                  {formatSec(synthElapsedSec)} / {formatSec(currentSynth.durationSec)} ·{' '}
                  {currentSynth.bpm} BPM · Preset: {synthPreset.toUpperCase()}
                </div>
              </div>

              {/* Real-time FFT Spectrum Bars */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 2.5,
                  height: 52,
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: '#020814',
                  border: '1px solid #234985',
                }}
              >
                {spectrumBars.map((barH, idx) => (
                  <div
                    key={idx}
                    style={{
                      width: 3.5,
                      height: `${barH}%`,
                      borderRadius: 2,
                      background: barH > 70 ? '#7ee787' : '#2589ff',
                      transition: 'height 75ms linear',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Synth Timbre Selector */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: '#9ec5fa',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Sliders size={13} />
                {isPt ? 'Timbre Web Audio:' : 'Web Audio Timbre:'}
              </span>
              {(
                [
                  { id: 'warm-pad', label: 'Warm Y2K Pad' },
                  { id: 'cyber-arp', label: 'Cyber Arp Saw' },
                  { id: 'crystal-bell', label: 'Crystal Bell' },
                ] as { id: SynthPreset; label: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSynthPreset(p.id)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    border:
                      synthPreset === p.id
                        ? '1px solid #93c5fd'
                        : '1px solid rgba(255,255,255,0.2)',
                    background:
                      synthPreset === p.id
                        ? 'rgba(37, 137, 255, 0.5)'
                        : 'rgba(255,255,255,0.08)',
                    color: '#ffffff',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Progress Bar */}
            <input
              type="range"
              min={0}
              max={currentSynth.durationSec}
              value={synthElapsedSec}
              onChange={(e) => setSynthElapsedSec(Number(e.target.value))}
              aria-label="Synth track progress"
              style={{ width: '100%' }}
            />

            {/* Synth Transport & Volume */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn-xp-chrome"
                  onClick={() => {
                    setSynthElapsedSec(0);
                    setSynthIndex((i) => {
                      const nextIdx = (i - 1 + SYNTH_TRACKS.length) % SYNTH_TRACKS.length;
                      setSynthPreset(SYNTH_TRACKS[nextIdx].preset);
                      return nextIdx;
                    });
                  }}
                  aria-label="Previous synth track"
                >
                  <SkipBack size={15} />
                </button>

                <button
                  type="button"
                  className="btn-xp-primary"
                  onClick={() => setSynthPlaying((p) => !p)}
                  aria-label={synthPlaying ? 'Pause synth' : 'Play synth'}
                >
                  {synthPlaying ? <Pause size={16} /> : <Play size={16} />}
                  {synthPlaying ? 'Pause' : 'Play Synth'}
                </button>

                <button
                  type="button"
                  className="btn-xp-chrome"
                  onClick={() => {
                    setSynthElapsedSec(0);
                    setSynthIndex((i) => {
                      const nextIdx = (i + 1) % SYNTH_TRACKS.length;
                      setSynthPreset(SYNTH_TRACKS[nextIdx].preset);
                      return nextIdx;
                    });
                  }}
                  aria-label="Next synth track"
                >
                  <SkipForward size={15} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="btn-xp-chrome"
                  onClick={() => setMuted((m) => !m)}
                  style={{ padding: '5px 8px' }}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                >
                  {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    setMuted(false);
                    setVolume(Number(e.target.value));
                  }}
                  aria-label="Synth volume"
                  style={{ width: 100 }}
                />
              </div>
            </div>

            {/* Synth Playlist */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#9ec5fa' }}>
                {t.music.playlistLabel} (Web Audio API — 100% Offline)
              </div>
              {SYNTH_TRACKS.map((tr, idx) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => {
                    setSynthIndex(idx);
                    setSynthPreset(tr.preset);
                    setSynthElapsedSec(0);
                    setSynthPlaying(true);
                  }}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 6,
                    border:
                      idx === synthIndex
                        ? '1px solid #6eb2ff'
                        : '1px solid rgba(255,255,255,0.15)',
                    background:
                      idx === synthIndex
                        ? 'rgba(37, 137, 255, 0.35)'
                        : 'rgba(255,255,255,0.06)',
                    color: '#ffffff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12.5,
                    cursor: 'pointer',
                  }}
                >
                  <span>
                    {idx + 1}. {tr.title} — {tr.bpm} BPM
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>
                    {formatSec(tr.durationSec)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
