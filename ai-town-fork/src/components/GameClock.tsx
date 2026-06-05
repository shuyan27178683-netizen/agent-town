import { useState, useEffect } from 'react';
import { useQuery } from 'convex/react';

// 1 real hour = 1 game day = 24 game hours → 1 game hour = 150_000 ms
const MS_PER_GAME_HOUR = 3_600_000 / 24;

/* eslint-disable @typescript-eslint/no-explicit-any */
const gameClockRef = 'ours/queries/gameClock:default' as any;
/* eslint-enable @typescript-eslint/no-explicit-any */

export function computeGameTime(epochRealTs: number, now: number) {
  const totalGameHours = (now - epochRealTs) / MS_PER_GAME_HOUR;
  const totalDays = Math.floor(totalGameHours / 24);
  const gameHour = Math.floor(((totalGameHours % 24) + 24) % 24);
  const gameDay = (totalDays % 365) + 1;     // 1–365
  const gameYear = Math.floor(totalDays / 365) + 1; // 1, 2, 3 …
  return { gameYear, gameDay, gameHour };
}

// Displays the current game time in the top-right corner of the map.
// Updates every 5 real seconds (1 game hour = 2.5 real minutes, so this is smooth).
export function GameClock() {
  const clock = useQuery(gameClockRef, {}) as { epochRealTs: number } | null | undefined;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(id);
  }, []);

  if (!clock) return null;

  const { gameYear, gameDay, gameHour } = computeGameTime(clock.epochRealTs, now);
  const isDay = gameHour >= 5 && gameHour < 18;

  return (
    <div className="text-xs text-white/90 font-mono bg-black/40 px-2 py-0.5 rounded pointer-events-none select-none whitespace-nowrap">
      {isDay ? '☀' : '🌙'} LIYAN {gameYear}年 第{gameDay}天{' '}
      {String(gameHour).padStart(2, '0')}:00
    </div>
  );
}
