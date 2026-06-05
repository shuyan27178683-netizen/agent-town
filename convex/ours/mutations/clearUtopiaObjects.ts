import { mutation } from '../../_generated/server';

export default mutation({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query('utopiaObjects').collect();
    await Promise.all(all.map((obj) => ctx.db.delete(obj._id)));
    return { deleted: all.length };
  },
});
