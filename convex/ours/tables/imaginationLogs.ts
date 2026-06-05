import { defineTable } from 'convex/server';
import { v } from 'convex/values';

export const imaginationLogs = defineTable({
  twinId: v.id('twins'),
  twinName: v.string(),
  source: v.union(v.literal('auto'), v.literal('forced')),
  steps: v.array(v.object({ q: v.string(), a: v.string() })),
  outcome: v.union(v.literal('placed'), v.literal('declined'), v.literal('skipped')),
  result: v.optional(
    v.object({
      style: v.string(),
      item: v.string(),
      x: v.number(),
      y: v.number(),
      width: v.number(),
      height: v.number(),
    }),
  ),
  createdAt: v.number(),
}).index('by_createdAt', ['createdAt']);
