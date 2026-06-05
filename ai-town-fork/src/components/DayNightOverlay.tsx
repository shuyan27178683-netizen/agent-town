import { useState, useEffect } from 'react';
import { useQuery } from 'convex/react';

// 1 real hour = 1 game day → 1 game hour = 150_000 ms
const MS_PER_GAME_HOUR = 3_600_000 / 24;

/* eslint-disable @typescript-eslint/no-explicit-any */
const gameClockRef = 'ours/queries/gameClock:default' as any;
/* eslint-enable @typescript-eslint/no-explicit-any */

// Day schedule (game hours, each = 2.5 real minutes):
//   Day   : hours  5 – 17  (14 h)
//   Night : hours 18 – 4   (10 h, through midnight)
//
// Opacity curve: sinusoidal peak of 0.35 at midnight (hour 0).
//   nightHour = position within the 10-h night window (0 = 18:00, 5 = midnight, 10 = 05:00)
//   opacity   = sin(nightHour / 10 * π) * 0.35
function computeNightOpacity(epochRealTs: number, now: number): number {
  const totalGameHours = (now - epochRealTs) / MS_PER_GAME_HOUR;
  const gameHour = ((totalGameHours % 24) + 24) % 24; // 0.0 – 24.0 float

  if (gameHour >= 5 && gameHour < 18) return 0; // full daytime

  // Map game hour to position within the 10-h night window
  const nightHour = gameHour >= 18 ? gameHour - 18 : gameHour + 6; // 0 – 10
  return Math.sin((nightHour / 10) * Math.PI) * 0.45;
}

// Deep-blue overlay that covers the entire game canvas.
// Opacity eases between 0 % (noon) and 35 % (midnight) via CSS transition.
// pointer-events-none so clicks pass through to the map.
export function DayNightOverlay() {
  const clock = useQuery(gameClockRef, {}) as { epochRealTs: number } | null | undefined;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(id);
  }, []);

  if (!clock) return null;

  const opacity = computeNightOpacity(clock.epochRealTs, now);

  return (
    <div
      className="absolute inset-0 pointer-events-none z-20"
      style={{
        backgroundColor: '#0a1628',
        opacity,
        transition: 'opacity 10s linear',
      }}
    />
  );
}
