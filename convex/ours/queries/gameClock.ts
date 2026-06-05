import { query } from '../../_generated/server';

// Public reactive query — frontend subscribes to get the game epoch.
// The actual current time is computed client-side from epochRealTs + Date.now().
// This avoids server round-trips and keeps the display smooth.
export default query({
  args: {},
  handler: async (ctx) => {
    const clock = await ctx.db.query('gameClock').first();
    if (!clock) return null;
    return { epochRealTs: clock.epochRealTs };
  },
});
