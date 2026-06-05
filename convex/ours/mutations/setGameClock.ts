import { mutation } from '../../_generated/server';
import { v } from 'convex/values';

// 1 real hour = 1 game day = 24 game hours
const MS_PER_GAME_HOUR = 3_600_000 / 24;

// Instructor time-control: set the game clock to any year/day/hour.
// Week boundary rule: every 7 game days (counting from Day 0) resets
// all twins' imaginationQuota to 10, regardless of previous usage.
// Jumping time via this mutation immediately applies that reset so the
// Dashboard reflects the correct quota for the target week.
export default mutation({
  args: {
    year: v.number(),
    day: v.number(),
    hour: v.number(),
  },
  handler: async (ctx, { year, day, hour }) => {
    const targetTotalHours = (year - 1) * 365 * 24 + (day - 1) * 24 + hour;
    const newEpoch = Date.now() - targetTotalHours * MS_PER_GAME_HOUR;
    // day-1 because day is 1-based; week counts from day 0
    const newWeek = Math.floor(((year - 1) * 365 + (day - 1)) / 7);

    const clock = await ctx.db.query('gameClock').first();
    const oldWeek = clock?.lastProcessedWeek ?? -1;

    if (clock) {
      await ctx.db.patch(clock._id, { epochRealTs: newEpoch, lastProcessedWeek: newWeek });
    } else {
      await ctx.db.insert('gameClock', { epochRealTs: newEpoch, lastProcessedWeek: newWeek });
    }

    // Week changed (forward or backward jump) → reset all twins' quota immediately.
    if (newWeek !== oldWeek) {
      const allTwins = await ctx.db.query('twins').collect();
      for (const twin of allTwins) {
        await ctx.db.patch(twin._id, { imaginationQuota: 10 });
      }
      return { weekChanged: true, resetCount: allTwins.length };
    }
    return { weekChanged: false, resetCount: 0 };
  },
});
