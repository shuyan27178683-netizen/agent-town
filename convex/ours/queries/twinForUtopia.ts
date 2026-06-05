import { internalQuery } from '../../_generated/server';
import { v } from 'convex/values';

// Internal helper for the utopiaParticipate action.
// Returns the twin's display name, current quota, and card intro (for LLM persona).
export default internalQuery({
  args: { twinId: v.id('twins') },
  handler: async (ctx, { twinId }) => {
    const twin = await ctx.db.get(twinId);
    if (!twin) return null;

    let cardIntro: string | undefined;
    if (twin.cardId) {
      const card = await ctx.db.get(twin.cardId);
      cardIntro = card?.intro ?? undefined;
    }

    return {
      pseudonym: twin.pseudonym,
      imaginationQuota: twin.imaginationQuota ?? 10,
      cardIntro,
    };
  },
});
