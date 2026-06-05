import { query } from '../../_generated/server';
import { v } from 'convex/values';

export default query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit = 30 }) => {
    const logs = await ctx.db
      .query('imaginationLogs')
      .withIndex('by_createdAt')
      .order('desc')
      .take(limit);
    return logs;
  },
});
