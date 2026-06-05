import { query } from '../../_generated/server';

// Public reactive query — frontend subscribes to render the 100×100 grid.
export default query({
  args: {},
  handler: async (ctx) => {
    return ctx.db.query('utopiaObjects').order('asc').collect();
  },
});
