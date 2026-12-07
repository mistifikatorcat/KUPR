"use client";

import React, { useRef, useState } from "react";


type PlayerState = "idle" | "playing" | "connecting" | "error";
type RadioPlayerProps = {
  onAnalyserReady: (analyser: AnalyserNode) => void;
  onPlaybackChange: (playing: boolean) => void;
};

// const STREAM_URL =
//   "https://radio.kupr.cc/listen/kotik_underground_pirate_radio_(kupr_133.7)/radio.mp3";

// const STREAM_URL = '/test.mp3'

const STREAM_URL =
  "https://radio.kupr.cc/radio/8000/radio.mp3";

export function RadioPlayer({ onAnalyserReady, onPlaybackChange }: RadioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const [playerState, setPlayerState] = useState<PlayerState>("idle");
  const [audioDebug, setAudioDebug] = useState("");

  const isPlaying = playerState === "playing";


  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      audio.pause();
      return
    }

    try {
      setPlayerState("connecting");

      if (!audioContextRef.current) {
        const context = new AudioContext();
        const analyser = context.createAnalyser();
        const source = context.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(context.destination);
        audioContextRef.current = context;
        analyserRef.current = analyser;
        onAnalyserReady(analyser);
      }
      if (!audio.src) {
        audio.src = STREAM_URL;
        audio.load();
      }
      await audioContextRef.current.resume();

      await audio.play();
    } catch (error) {
      console.error("Unable to connect", error);
      setPlayerState("error");
    }
  };

  return (
    <div className="player">
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        // src={STREAM_URL}
        preload="none"
        onPlaying={() => {
          setPlayerState("playing")
          onPlaybackChange(true)
          setTimeout(() => {
            const context = audioContextRef.current;
            const analyser = analyserRef.current;

            if (!context || !analyser) return;

            const data = new Uint8Array(analyser.fftSize);
            analyser.getByteTimeDomainData(data);

            const min = Math.min(...data);
            const max = Math.max(...data);

            setAudioDebug(
              `Context: ${context.state} | Samples: ${min}–${max}`
            );
          }, 3000);
        }}
        onPause={() => {
          setPlayerState("idle")
          onPlaybackChange(false)
        }}
        onWaiting={() => setPlayerState("connecting")}
        onError={() => {
          setPlayerState("error")
          onPlaybackChange(false)
        }}
      />
      <button
        className="player__button"
        type="button"
        onClick={togglePlayback}
      >
        <span>
          {isPlaying ? "DISCONNECT" : "TUNE IN"}
        </span>
        <span>{isPlaying ? "■" : "▶"}</span>
      </button>

      <span className="player__state">
        {playerState === "idle" && "RECEIVER IDLE"}
        {playerState === "connecting" && "CONNECTING..."}
        {playerState === "playing" && "SIGNAL LOCKED"}
        {playerState === "error" && "SIGNAL LOST"}
      </span>
      <small>{audioDebug}</small>
    </div>
  )
}