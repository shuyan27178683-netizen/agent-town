import { internalMutation } from '../../_generated/server';
import { api } from '../../_generated/api';

// 1 real hour = 1 game day = 24 game hours
const MS_PER_GAME_HOUR = 3_600_000 / 24;

// Runs every real minute via cron (registered in convex/crons.ts).
// Responsibilities:
//   1. Initialize gameClock on first run.
//   2. Check for new game-week → reset all twins' imaginationQuota to 10.
//   3. Check for new game-day → pick 3 random active twins and trigger
//      utopiaParticipate action for each (the daily imagination round).
export default internalMutation({
  args: {},
  handler: async (ctx) => {
    let clock = await ctx.db.query('gameClock').first();

    if (!clock) {
      await ctx.db.insert('gameClock', {
        epochRealTs: Date.now(),
        lastProcessedWeek: 0,
        lastImaginationDay: -1,
      });
      console.log('[gameClock] Initialized: LIYAN Year 1 Day 1 Hour 0');
      return;
    }

    const totalGameHours = (Date.now() - clock.epochRealTs) / MS_PER_GAME_HOUR;
    const totalGameDays = Math.floor(totalGameHours / 24);
    const currentWeek = Math.floor(totalGameDays / 7);

    // ── Weekly quota reset ─────────────────────────────────────────────
    if (currentWeek > clock.lastProcessedWeek) {
      const allTwins = await ctx.db.query('twins').collect();
      for (const twin of allTwins) {
        await ctx.db.patch(twin._id, { imaginationQuota: 10 });
      }
      await ctx.db.patch(clock._id, { lastProcessedWeek: currentWeek });
      console.log(
        `[gameClock] Week ${currentWeek} started. Reset imaginationQuota for ${allTwins.length} twins.`,
      );
      // Re-fetch so lastImaginationDay check below uses updated doc
      clock = (await ctx.db.query('gameClock').first())!;
    }

    // ── Daily imagination pick ─────────────────────────────────────────
    const lastImagDay = clock.lastImaginationDay ?? -1;
    if (totalGameDays > lastImagDay) {
      const activeTwins = await ctx.db
        .query('twins')
        .withIndex('state', (q) => q.eq('state', 'active'))
        .collect();

      // Shuffle and pick up to 3
      const shuffled = [...activeTwins].sort(() => Math.random() - 0.5);
      const picked = shuffled.slice(0, Math.min(3, shuffled.length));

      for (const twin of picked) {
        await ctx.scheduler.runAfter(0, api.ours.actions.utopiaParticipate.default, {
          twinId: twin._id,
        });
      }

      await ctx.db.patch(clock._id, { lastImaginationDay: totalGameDays });
      console.log(
        `[gameClock] Day ${totalGameDays}: triggered imagination for ${picked.length} twins.`,
      );
    }
  },
});
