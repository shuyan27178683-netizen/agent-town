'use node';

import { action } from '../../_generated/server';
import { v } from 'convex/values';
import { internal, api } from '../../_generated/api';
import { callDeepseekAPI } from '../lib/deepseekClient';
import { UTOPIA_ASSETS, UTOPIA_STYLES } from '../lib/utopiaAssetManifest';

const MS_PER_GAME_HOUR = 3_600_000 / 24;
const FLASH_MODEL = 'deepseek-chat';

async function ask(system: string, question: string): Promise<string> {
  const result = await callDeepseekAPI({
    model: FLASH_MODEL,
    system,
    messages: [{ role: 'user', content: question }],
    maxTokens: 80,
  });
  return result.text.trim();
}

// Main utopia participation flow.
// Called daily by the cron for 3 random players, or force-triggered from instructor console.
export default action({
  args: {
    twinId: v.id('twins'),
    source: v.optional(v.union(v.literal('auto'), v.literal('forced'))),
    bypassQuota: v.optional(v.boolean()),
  },
  handler: async (ctx, { twinId, source = 'auto', bypassQuota = false }) => {
    if (!process.env.DEEPSEEK_API_KEY) {
      console.log('[utopia] DEEPSEEK_API_KEY not set — skipping');
      return { skipped: 'no_api_key' };
    }

    // ── 1. Load twin data ──────────────────────────────────────────────────
    const twin = await ctx.runQuery(internal.ours.queries.twinForUtopia.default, { twinId });
    if (!twin) return { skipped: 'twin_not_found' };

    if (!bypassQuota && twin.imaginationQuota <= 0) {
      console.log(`[utopia] ${twin.pseudonym} has 0 quota, skipping`);
      await ctx.runMutation(internal.ours.mutations.recordImaginationLog.default, {
        twinId, twinName: twin.pseudonym, source,
        steps: [], outcome: 'skipped', createdAt: Date.now(),
      });
      return { skipped: 'no_quota' };
    }

    // ── 2. Compute game time context ───────────────────────────────────────
    const clock = await ctx.runQuery(api.ours.queries.gameClock.default, {});
    const totalGameHours = clock
      ? (Date.now() - clock.epochRealTs) / MS_PER_GAME_HOUR
      : 0;
    const totalDays = Math.floor(totalGameHours / 24);
    const currentWeek = Math.floor(totalDays / 7);
    const daysUntilReset = (currentWeek + 1) * 7 - totalDays;
    const quota = twin.imaginationQuota;

    const persona = twin.cardIntro
      ? `你是${twin.pseudonym}。${twin.cardIntro}`
      : `你是${twin.pseudonym}，一位生活在LIYAN理想国的居民。`;
    const system = `${persona} 请用第一人称、保持性格特色简短作答。`;

    console.log(`[utopia] Starting imagination for ${twin.pseudonym} (source=${source}, quota=${quota})`);

    const steps: { q: string; a: string }[] = [];

    // ── Q1: 是否愿意今天想象 ─────────────────────────────────────────────
    const q1 = bypassQuota
      ? `你现在被邀请进行一次特别想象。你愿意吗？请只回答"是"或"否"。`
      : `你现在拥有 ${quota} 次想象机会，距离下次想象力刷新还有 ${daysUntilReset} 天。` +
        `你是否选择今天进行想象？请只回答"是"或"否"。`;
    const a1 = await ask(system, q1);
    steps.push({ q: q1, a: a1 });
    console.log(`[utopia] Q1: ${a1}`);

    const agreed =
      /是|好|想|继续|愿意|当然|可以|yes|ok/i.test(a1) &&
      !/不|否|算了|no/i.test(a1);

    if (!agreed && !bypassQuota) {
      console.log(`[utopia] ${twin.pseudonym} declined.`);
      await ctx.runMutation(internal.ours.mutations.recordImaginationLog.default, {
        twinId, twinName: twin.pseudonym, source, steps, outcome: 'declined', createdAt: Date.now(),
      });
      return { result: 'declined' };
    }

    // ── Q2: 选风格 ──────────────────────────────────────────────────────
    const q2 = `在 ${UTOPIA_STYLES.join('、')} 这几种风格中，你最喜欢哪一种？请只回答其中一个风格的准确名称。`;
    const a2 = await ask(system, q2);
    steps.push({ q: q2, a: a2 });
    console.log(`[utopia] Q2: ${a2}`);
    const chosenStyle = UTOPIA_STYLES.find((s) => a2.includes(s)) ?? UTOPIA_STYLES[0];

    // ── Q3: 选物品 ──────────────────────────────────────────────────────
    const items = UTOPIA_ASSETS[chosenStyle];
    const q3 = `在 ${chosenStyle} 风格中有以下物品：${items.join('、')}。你想放置哪一件？请只回答物品的准确名称。`;
    const a3 = await ask(system, q3);
    steps.push({ q: q3, a: a3 });
    console.log(`[utopia] Q3: ${a3}`);
    const chosenItem = items.find((i) => a3.includes(i)) ?? items[0];

    // ── Q4: 选坐标 ──────────────────────────────────────────────────────
    const q4 =
      `理想国是一个 100×100 的共建空间（x: 0–99，y: 0–99）。` +
      `你想把「${chosenItem}」放在哪个坐标？请以 JSON 格式回答，例如：{"x": 50, "y": 30}`;
    const a4 = await ask(system, q4);
    steps.push({ q: q4, a: a4 });
    console.log(`[utopia] Q4: ${a4}`);

    let x = 50, y = 50;
    try {
      const m = a4.match(/\{[^}]+\}/);
      if (m) {
        const c = JSON.parse(m[0]);
        x = Math.max(0, Math.min(99, Math.round(Number(c.x) || 50)));
        y = Math.max(0, Math.min(99, Math.round(Number(c.y) || 50)));
      }
    } catch { /* use defaults */ }

    // ── Q5: 选尺寸 ──────────────────────────────────────────────────────
    const q5 =
      `你想让「${chosenItem}」占据多大面积？宽和高各最多 5 格。` +
      `请以 JSON 格式回答，例如：{"width": 2, "height": 2}`;
    const a5 = await ask(system, q5);
    steps.push({ q: q5, a: a5 });
    console.log(`[utopia] Q5: ${a5}`);

    let width = 2, height = 2;
    try {
      const m = a5.match(/\{[^}]+\}/);
      if (m) {
        const s = JSON.parse(m[0]);
        width = Math.max(1, Math.min(5, Math.round(Number(s.width) || 2)));
        height = Math.max(1, Math.min(5, Math.round(Number(s.height) || 2)));
      }
    } catch { /* use defaults */ }

    // ── 写入数据库 & 扣除份额 ───────────────────────────────────────────
    await ctx.runMutation(internal.ours.mutations.recordUtopiaObject.default, {
      twinId, x, y, style: chosenStyle, assetName: chosenItem, width, height,
      declaration: `${twin.pseudonym} 在 LIYAN 理想国放置了「${chosenItem}」`,
    });

    // ── 写入想象日志 ────────────────────────────────────────────────────
    await ctx.runMutation(internal.ours.mutations.recordImaginationLog.default, {
      twinId,
      twinName: twin.pseudonym,
      source,
      steps,
      outcome: 'placed',
      result: { style: chosenStyle, item: chosenItem, x, y, width, height },
      createdAt: Date.now(),
    });

    console.log(
      `[utopia] ✓ ${twin.pseudonym} placed "${chosenItem}" (${chosenStyle}) ` +
      `at (${x},${y}) size ${width}×${height}`,
    );
    return { result: 'placed', style: chosenStyle, item: chosenItem, x, y, width, height };
  },
});
