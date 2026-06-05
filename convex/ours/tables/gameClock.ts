import { defineTable } from 'convex/server';
import { v } from 'convex/values';

// Singleton table (always exactly one row).
//
// Time model: 1 real hour = 1 game day = 24 game hours.
//   MS_PER_GAME_HOUR = 3_600_000 / 24 = 150_000 ms (2.5 real minutes)
//
// epochRealTs: real-world ms timestamp that maps to LIYAN Year 1, Day 1, Hour 0.
//   Shifting this value shifts the entire game timeline (used by instructor control).
//
// lastProcessedWeek: last game-week number that triggered an imaginationQuota reset.
//   Prevents double-resetting when the cron fires multiple times in one game-week.
export const gameClock = defineTable({
  epochRealTs: v.number(),
  lastProcessedWeek: v.number(),
  // Absolute game-day index on which the last daily imagination pick ran.
  // Prevents double-triggering imagination on the same game day.
  lastImaginationDay: v.optional(v.number()),
});
