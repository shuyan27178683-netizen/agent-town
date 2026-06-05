import { mutation } from '../../_generated/server';
import { v } from 'convex/values';
import { api } from '../../_generated/api';

// Instructor-triggered force imagination.
// Bypasses the daily quota check and runs utopiaParticipate immediately.
export default mutation({
  args: { twinId: v.id('twins') },
  handler: async (ctx, { twinId }) => {
    const twin = await ctx.db.get(twinId);
    if (!twin) throw new Error('Twin not found');
    if (twin.state !== 'active') throw new Error(`Twin is not active (state: ${twin.state})`);

    await ctx.scheduler.runAfter(0, api.ours.actions.utopiaParticipate.default, {
      twinId,
      source: 'forced',
      bypassQuota: true,
    });

    return { scheduled: true, pseudonym: twin.pseudonym };
  },
});
