import { internalMutation } from '../../_generated/server';
import { v } from 'convex/values';

// Internal mutation called by utopiaParticipate action after LLM decisions are made.
// Writes the object to utopiaObjects and deducts 1 imaginationQuota from the twin.
export default internalMutation({
  args: {
    twinId: v.id('twins'),
    x: v.number(),
    y: v.number(),
    style: v.string(),
    assetName: v.string(),
    width: v.number(),
    height: v.number(),
    declaration: v.optional(v.string()),
  },
  handler: async (ctx, { twinId, x, y, style, assetName, width, height, declaration }) => {
    await ctx.db.insert('utopiaObjects', {
      x, y, style, assetName, width, height,
      creatorTwinId: twinId,
      declaration,
      placedAt: Date.now(),
    });

    const twin = await ctx.db.get(twinId);
    if (twin) {
      const current = twin.imaginationQuota ?? 10;
      await ctx.db.patch(twinId, { imaginationQuota: Math.max(0, current - 1) });
    }
  },
});
