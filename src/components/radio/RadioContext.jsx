import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { base44 } from "@/api/base44Client";

const RadioContext = createContext(null);

export function RadioProvider({ children }) {
  const audioRef = useRef(null);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [playlist, setPlaylist] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isMinimized, setIsMinimized] = useState(true);
  const [repeatMode, setRepeatMode] = useState('none'); // none, one, all
  const [shuffleMode, setShuffleMode] = useState(false);
  const [playHistory, setPlayHistory] = useState([]);
  const [listenersCount, setListenersCount] = useState(0);

  // Initialize audio element
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.volume = volume;
    }

    const audio = audioRef.current;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleDurationChange = () => setDuration(audio.duration);
    const handleEnded = () => {
      if (repeatMode === 'one') {
        audio.currentTime = 0;
        audio.play().catch(console.error);
      } else if (shuffleMode && playlist.length > 1) {
        const randomIndex = Math.floor(Math.random() * playlist.length);
        if (randomIndex !== currentIndex) {
          setCurrentIndex(randomIndex);
          play(playlist[randomIndex]);
        } else {
          next();
        }
      } else if (currentIndex < playlist.length - 1) {
        next();
      } else if (repeatMode === 'all') {
        setCurrentIndex(0);
        play(playlist[0]);
      } else {
        setIsPlaying(false);
      }
    };
    const handleLoadStart = () => setIsLoading(true);
    const handleCanPlay = () => setIsLoading(false);
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('loadstart', handleLoadStart);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('loadstart', handleLoadStart);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
    };
  }, [currentIndex, playlist.length]);

  // Update volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const play = useCallback(async (track, trackList = null) => {
    if (!track?.audio_url) return;

    if (trackList) {
      setPlaylist(trackList);
      const idx = trackList.findIndex(t => t.id === track.id);
      setCurrentIndex(idx >= 0 ? idx : 0);
    }

    if (currentTrack?.id !== track.id) {
      setCurrentTrack(track);
      audioRef.current.src = track.audio_url;

      // Track play in history
      setPlayHistory(prev => [...prev.slice(-49), track.id]);

      // Update play count in DB
      if (track.id) {
        try {
          const tracks = await base44.entities.RadioTrack.filter({ id: track.id });
          if (tracks[0]) {
            await base44.entities.RadioTrack.update(track.id, {
              play_count: (tracks[0].play_count || 0) + 1,
              last_played: new Date().toISOString(),
            });
          }
        } catch (e) {
          console.warn('Could not update play count:', e);
        }
      }
    }

    audioRef.current.play().catch(console.error);
    setIsMinimized(false);
  }, [currentTrack]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const toggle = useCallback(() => {
    if (isPlaying) {
      pause();
    } else if (currentTrack) {
      audioRef.current.play().catch(console.error);
    }
  }, [isPlaying, currentTrack, pause]);

  const next = useCallback(() => {
    if (playlist.length === 0) return;
    const nextIndex = (currentIndex + 1) % playlist.length;
    setCurrentIndex(nextIndex);
    play(playlist[nextIndex]);
  }, [playlist, currentIndex, play]);

  const previous = useCallback(() => {
    if (playlist.length === 0) return;
    if (currentTime > 3) {
      seek(0);
    } else {
      const prevIndex = (currentIndex - 1 + playlist.length) % playlist.length;
      setCurrentIndex(prevIndex);
      play(playlist[prevIndex]);
    }
  }, [playlist, currentIndex, currentTime, play]);

  const seek = useCallback((time) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  }, []);

  const seekPercent = useCallback((percent) => {
    if (audioRef.current && duration) {
      audioRef.current.currentTime = (percent / 100) * duration;
    }
  }, [duration]);

  const adjustVolume = useCallback((newVolume) => {
    setVolume(Math.max(0, Math.min(1, newVolume)));
    setIsMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(prev => !prev);
  }, []);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setCurrentTrack(null);
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  const toggleRepeat = useCallback(() => {
    setRepeatMode(prev => {
      if (prev === 'none') return 'all';
      if (prev === 'all') return 'one';
      return 'none';
    });
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffleMode(prev => !prev);
  }, []);

  // Like current track
  const likeCurrentTrack = useCallback(async () => {
    if (!currentTrack?.id) return;
    
    try {
      const tracks = await base44.entities.RadioTrack.filter({ id: currentTrack.id });
      if (tracks[0]) {
        await base44.entities.RadioTrack.update(currentTrack.id, {
          likes_count: (tracks[0].likes_count || 0) + 1,
        });
      }
    } catch (e) {
      console.warn('Could not like track:', e);
    }
  }, [currentTrack]);

  // Load radio playlist from DB
  const loadRadioPlaylist = useCallback(async () => {
    try {
      const tracks = await base44.entities.RadioTrack.filter({ is_active: true }, '-play_count');
      setPlaylist(tracks);
      return tracks;
    } catch (e) {
      console.warn('Could not load playlist:', e);
      return [];
    }
  }, []);

  const value = {
    // State
    currentTrack,
    isPlaying,
    volume,
    isMuted,
    currentTime,
    duration,
    isLoading,
    playlist,
    currentIndex,
    isMinimized,
    repeatMode,
    shuffleMode,
    playHistory,
    listenersCount,

    // Actions
    play,
    pause,
    toggle,
    next,
    previous,
    seek,
    seekPercent,
    adjustVolume,
    toggleMute,
    stop,
    setPlaylist,
    setIsMinimized,
    toggleRepeat,
    toggleShuffle,
    likeCurrentTrack,
    loadRadioPlaylist,
  };

  return (
    <RadioContext.Provider value={value}>
      {children}
    </RadioContext.Provider>
  );
}

export function useRadio() {
  const context = useContext(RadioContext);
  if (!context) {
    throw new Error('useRadio must be used within a RadioProvider');
  }
  return context;
}

export default RadioContext;