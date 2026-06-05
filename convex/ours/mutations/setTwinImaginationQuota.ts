import { mutation } from '../../_generated/server';
import { v } from 'convex/values';

// Instructor override: set imaginationQuota for a specific twin to any value.
// Used from the instructor console for testing or manual adjustment.
export default mutation({
  args: {
    twinId: v.id('twins'),
    quota: v.number(),
  },
  handler: async (ctx, { twinId, quota }) => {
    const twin = await ctx.db.get(twinId);
    if (!twin) throw new Error('Twin not found');
    await ctx.db.patch(twinId, { imaginationQuota: quota });
    return { pseudonym: twin.pseudonym, quota };
  },
});
