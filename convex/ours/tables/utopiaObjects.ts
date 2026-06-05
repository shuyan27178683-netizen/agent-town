import { defineTable } from 'convex/server';
import { v } from 'convex/values';

export const utopiaObjects = defineTable({
  x: v.number(),           // grid column 0–99
  y: v.number(),           // grid row 0–99
  style: v.string(),       // style folder name, e.g. "Cyberpunk"
  assetName: v.string(),   // item name without extension, e.g. "billboard"
  width: v.number(),       // grid cells wide (1–5)
  height: v.number(),      // grid cells tall (1–5)
  creatorTwinId: v.id('twins'),
  declaration: v.optional(v.string()),
  placedAt: v.number(),
})
  .index('creatorTwinId', ['creatorTwinId'])
  .index('placedAt', ['placedAt']);
