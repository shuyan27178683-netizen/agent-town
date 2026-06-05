import { query } from '../../_generated/server';
import { v } from 'convex/values';

// Returns mentalEnergy + imaginationQuota for a twin looked up by pseudonym.
// Used by the PlayerDetails card to render the mental energy bar.
export default query({
  args: { pseudonym: v.string() },
  handler: async (ctx, { pseudonym }) => {
    const twin = await ctx.db
      .query('twins')
      .withIndex('pseudonym', (q) => q.eq('pseudonym', pseudonym))
      .first();
    if (!twin) return null;
    return {
      mentalEnergy: twin.mentalEnergy ?? 100,
      imaginationQuota: twin.imaginationQuota ?? 10,
    };
  },
});
