"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SFX_PATHS, type SfxName } from "@/hooks/useSoundEffects";

const PREF_KEY = "sq_audio_prefs";

type AudioPrefs = {
  bgm: boolean;
  sfx: boolean;
};

const DEFAULT_PREFS: AudioPrefs = { bgm: true, sfx: true };

function readPrefs(): AudioPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      bgm: typeof parsed.bgm === "boolean" ? parsed.bgm : true,
      sfx: typeof parsed.sfx === "boolean" ? parsed.sfx : true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function writePrefs(prefs: AudioPrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
  } catch {
    // localStorage bisa diblokir (mode privat); abaikan saja.
  }
}

type Options = {
  /** Set null untuk mematikan BGM di halaman ini (hanya SFX). */
  bgmSrc?: string | null;
  bgmVolume?: number;
  sfxVolume?: number;
};

/**
 * Audio game terpusat: BGM loop + SFX, dengan preferensi tersimpan,
 * unlock autoplay pada interaksi pertama, dan toggle on/off.
 */
export function useGameAudio(options: Options = {}) {
  const { bgmSrc = "/sounds/bgm-arena.mp3", bgmVolume = 0.3, sfxVolume = 0.75 } = options;

  const [bgmEnabled, setBgmEnabled] = useState(DEFAULT_PREFS.bgm);
  const [sfxEnabled, setSfxEnabled] = useState(DEFAULT_PREFS.sfx);
  const [isReady, setIsReady] = useState(false);
  // Preferensi baru boleh ditulis setelah nilai tersimpan selesai dibaca,
  // supaya default tidak menimpa pilihan pengguna saat mount.
  const [prefsHydrated, setPrefsHydrated] = useState(false);

  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const bgmEnabledRef = useRef(DEFAULT_PREFS.bgm);
  const sfxEnabledRef = useRef(DEFAULT_PREFS.sfx);

  // Sinkronkan preferensi + siapkan elemen BGM sekali per halaman.
  useEffect(() => {
    const prefs = readPrefs();
    setBgmEnabled(prefs.bgm);
    setSfxEnabled(prefs.sfx);
    bgmEnabledRef.current = prefs.bgm;
    sfxEnabledRef.current = prefs.sfx;
    setPrefsHydrated(true);

    if (!bgmSrc || typeof window === "undefined") {
      setIsReady(true);
      return;
    }

    const audio = new Audio(bgmSrc);
    audio.loop = true;
    audio.volume = bgmVolume;
    bgmRef.current = audio;
    setIsReady(true);

    return () => {
      audio.pause();
      audio.src = "";
      bgmRef.current = null;
    };
  }, [bgmSrc, bgmVolume]);

  useEffect(() => {
    bgmEnabledRef.current = bgmEnabled;
    if (!prefsHydrated) return;
    writePrefs({ bgm: bgmEnabled, sfx: sfxEnabledRef.current });
  }, [bgmEnabled, prefsHydrated]);

  useEffect(() => {
    sfxEnabledRef.current = sfxEnabled;
    if (!prefsHydrated) return;
    writePrefs({ bgm: bgmEnabledRef.current, sfx: sfxEnabled });
  }, [sfxEnabled, prefsHydrated]);

  // Mainkan / jeda BGM sesuai toggle. Autoplay yang diblokir akan dicoba
  // lagi oleh listener gesture di bawah.
  useEffect(() => {
    if (!isReady) return;
    const audio = bgmRef.current;
    if (!audio) return;

    if (bgmEnabled) {
      void audio.play().catch(() => undefined);
    } else {
      audio.pause();
    }
  }, [bgmEnabled, isReady]);

  // Browser modern memblokir audio sebelum interaksi pengguna.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const unlock = () => {
      const audio = bgmRef.current;
      if (audio && bgmEnabledRef.current && audio.paused) {
        void audio.play().catch(() => undefined);
      }
    };

    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const playSfx = useCallback(
    (name: SfxName) => {
      if (!sfxEnabledRef.current || typeof window === "undefined") return;
      const audio = new Audio(SFX_PATHS[name]);
      audio.volume = sfxVolume;
      audio.play().catch(() => undefined);
    },
    [sfxVolume],
  );

  const toggleBgm = useCallback(() => setBgmEnabled((prev) => !prev), []);
  const toggleSfx = useCallback(() => setSfxEnabled((prev) => !prev), []);

  return {
    playSfx,
    bgmEnabled,
    sfxEnabled,
    toggleBgm,
    toggleSfx,
    setBgmEnabled,
    setSfxEnabled,
  };
}
