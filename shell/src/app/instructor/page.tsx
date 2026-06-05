'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { useQuery, useMutation } from 'convex/react';

// String-form refs — see chat/page.tsx for rationale.
/* eslint-disable @typescript-eslint/no-explicit-any */
const twinListRef = 'ours/queries/instructorTwinList:default' as any;
const activeInteractionsRef = 'ours/queries/instructorActiveInteractions:default' as any;
const defaultWorldStatusRef = 'ours/queries/defaultWorldStatus:default' as any;
const worldStatusRef = 'ours/queries/worldStatus:default' as any;
const townEventRef = 'ours/queries/getTownEvent:default' as any;
const townAgentsRef = 'ours/queries/instructorTownAgents:default' as any;

const promoteRef = 'ours/mutations/promoteTwinToAgent:default' as any;
const leaveTwinsRef = 'ours/mutations/leaveTwinsFromTown:default' as any;
const startDungeonRef = 'ours/mutations/startDungeonGame:default' as any;
const setEventRef = 'ours/mutations/setTownEvent:default' as any;
const clearEventRef = 'ours/mutations/clearTownEvent:default' as any;
const freezeRef = 'ours/mutations/devForceFreezeWorld:default' as any;
const resumeRef = 'ours/mutations/devForceResumeWorld:default' as any;
const cancelInteractionRef = 'ours/mutations/cancelInteraction:default' as any;
const gameClockQueryRef = 'ours/queries/gameClock:default' as any;
const setGameClockRef = 'ours/mutations/setGameClock:default' as any;
const setTwinImaginationQuotaRef = 'ours/mutations/setTwinImaginationQuota:default' as any;
const forceImaginationRef = 'ours/mutations/forceImagination:default' as any;
const recentImaginationLogsRef = 'ours/queries/recentImaginationLogs:default' as any;
const clearUtopiaObjectsRef = 'ours/mutations/clearUtopiaObjects:default' as any;
// ai-town engine controls (testing.ts exports these as public mutations)
const aiTownResumeRef = 'testing:resume' as any;
const aiTownStopRef = 'testing:stop' as any;
// testing:kick is an internalMutation upstream — use our public wrapper.
const aiTownKickRef = 'ours/mutations/kickEngine:default' as any;
/* eslint-enable @typescript-eslint/no-explicit-any */

type TownAgent = {
  playerId: string;
  name: string;
  position: { x: number; y: number };
  inDungeon: boolean;
};

type Twin = {
  _id: string;
  pseudonym: string;
  state: string;
  hasCard: boolean;
  createdAt: number;
  isSynthetic: boolean;
};

type Interaction = {
  _id: string;
  type: string;
  status: string;
  phase: string;
  turnIndex: number;
  participantCount: number;
  originType: string;
  worldId?: string;
  startedAt: number;
  endedAt?: number;
  winner?: string;
};

export default function InstructorDashboard() {
  return (
    <main className="mx-auto max-w-6xl space-y-8 p-6">
      <header className="border-b pb-4 dark:border-neutral-700">
        <h1 className="text-2xl font-bold">教师控制台</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          能用就行，样式以后再说 · v1
        </p>
      </header>

      <WorldSection />
      <GameClockSection />
      <ImaginationQuotaSection />
      <ForceImaginationSection />
      <ImaginationLogsSection />
      <TownEventSection />
      <TwinsSection />
      <DungeonsSection />
    </main>
  );
}

function WorldSection() {
  const defaultWorld = useQuery(defaultWorldStatusRef, {}) as
    | { worldId: string; status: string }
    | null
    | undefined;
  const fullStatus = useQuery(worldStatusRef, {}) as
    | { state: string; nextChange?: number }
    | null
    | undefined;
  const freeze = useMutation(freezeRef);
  const resume = useMutation(resumeRef);
  const aiTownResume = useMutation(aiTownResumeRef);
  const aiTownStop = useMutation(aiTownStopRef);
  const aiTownKick = useMutation(aiTownKickRef);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFrozen = fullStatus?.state === 'frozen';
  const engineStopped =
    defaultWorld?.status === 'stoppedByDeveloper' ||
    defaultWorld?.status === 'inactive';
  const engineRunning = defaultWorld?.status === 'running';

  const wrap = async (fn: () => Promise<unknown>) => {
    setPending(true); setError(null);
    try { await fn(); } catch (e) { setError((e as Error).message); }
    finally { setPending(false); }
  };

  return (
    <section className="space-y-3 rounded border p-4 dark:border-neutral-700">
      <h2 className="text-lg font-semibold">小镇状态</h2>
      {defaultWorld === undefined && <p>加载中…</p>}
      {defaultWorld === null && (
        <p className="text-amber-600">还没有默认世界，先初始化 ai-town。</p>
      )}
      {defaultWorld && (
        <>
          <div className="space-y-1 text-sm">
            <div>
              <span className="text-neutral-500">世界 ID：</span>{' '}
              <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">
                {defaultWorld.worldId}
              </code>
            </div>
            <div>
              <span className="text-neutral-500">ai-town 引擎：</span>{' '}
              <code
                className={
                  engineRunning
                    ? 'text-green-600 font-semibold'
                    : engineStopped
                      ? 'text-red-600 font-semibold'
                      : 'text-amber-600'
                }
              >
                {defaultWorld.status}
              </code>
              {engineStopped && (
                <span className="ml-2 text-xs text-red-600">
                  ⚠ 引擎停止时 AI 角色不会移动，点「启动引擎」恢复
                </span>
              )}
            </div>
            <div>
              <span className="text-neutral-500">节奏：</span>{' '}
              <code className={isFrozen ? 'text-blue-600' : 'text-green-600'}>
                {fullStatus?.state === 'live' ? '课中 · 快速 (2.5s/tick)' : fullStatus?.state === 'frozen' ? '下课 · 慢速 (30s/tick)' : 'unknown'}
              </code>
              <span className="ml-2 text-xs text-neutral-500">
                （24/7 在线，state 控制 tick 速度而非开关）
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => wrap(() => aiTownResume({}))}
              disabled={pending || engineRunning}
              className="rounded bg-emerald-600 px-3 py-1 text-sm text-white disabled:opacity-50"
            >
              启动引擎
            </button>
            <button
              onClick={() => wrap(() => aiTownStop({}))}
              disabled={pending || engineStopped}
              className="rounded bg-red-600 px-3 py-1 text-sm text-white disabled:opacity-50"
            >
              停止引擎
            </button>
            <button
              onClick={() => wrap(() => aiTownKick({}))}
              disabled={pending}
              className="rounded bg-yellow-600 px-3 py-1 text-sm text-white disabled:opacity-50"
              title="强制推进一帧——当引擎在线但看起来卡住时有用"
            >
              踢一下
            </button>
            <div className="ml-4 border-l pl-4 dark:border-neutral-700">
              <button
                onClick={() => wrap(() => freeze({}))}
                disabled={pending || isFrozen}
                className="rounded bg-blue-600 px-3 py-1 text-sm text-white disabled:opacity-50"
                title="切到下课节奏：30 秒一 tick，省 LLM 费但小镇仍然活着"
              >
                下课（30s/tick）
              </button>
              <button
                onClick={() => wrap(() => resume({}))}
                disabled={pending || !isFrozen}
                className="ml-2 rounded bg-green-600 px-3 py-1 text-sm text-white disabled:opacity-50"
                title="切到课中节奏：2.5 秒一 tick，正常对话速度"
              >
                上课（2.5s/tick）
              </button>
            </div>
          </div>
          {error && <p className="text-red-600">{error}</p>}
        </>
      )}
    </section>
  );
}

// 1 real hour = 1 game day = 24 game hours → 1 game hour = 150_000 ms
const MS_PER_GAME_HOUR = 3_600_000 / 24;

function computeGameTime(epochRealTs: number, now: number) {
  const totalGameHours = (now - epochRealTs) / MS_PER_GAME_HOUR;
  const totalDays = Math.floor(totalGameHours / 24);
  const gameHour = Math.floor(((totalGameHours % 24) + 24) % 24);
  const gameDay = (totalDays % 365) + 1;
  const gameYear = Math.floor(totalDays / 365) + 1;
  return { gameYear, gameDay, gameHour };
}

function GameClockSection() {
  const clock = useQuery(gameClockQueryRef, {}) as { epochRealTs: number } | null | undefined;
  const setClockMutation = useMutation(setGameClockRef);
  const [year, setYear] = useState(1);
  const [day, setDay] = useState(1);
  const [hour, setHour] = useState(8);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(id);
  }, []);

  const currentTime = clock ? computeGameTime(clock.epochRealTs, now) : null;

  const onSet = async () => {
    if (year < 1 || day < 1 || day > 365 || hour < 0 || hour > 23) {
      setError('年份≥1，日期1–365，小时0–23');
      return;
    }
    setPending(true); setError(null);
    try {
      await setClockMutation({ year, day, hour });
    } catch (e) { setError((e as Error).message); }
    finally { setPending(false); }
  };

  const inputCls = 'w-20 rounded border px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900';

  return (
    <section className="space-y-3 rounded border p-4 dark:border-neutral-700">
      <h2 className="text-lg font-semibold">游戏时钟控制</h2>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        1 真实小时 = 1 游戏天。365 天为一年，初始年号 LIYAN 1 年。
      </p>

      {clock === undefined && <p className="text-sm">加载中…</p>}
      {clock === null && (
        <p className="text-sm text-amber-600">时钟未初始化——cron 首次运行后自动创建（约 1 分钟）。</p>
      )}
      {currentTime && (
        <div className="rounded bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-sm font-mono">
          当前游戏时间：LIYAN {currentTime.gameYear} 年 · 第 {currentTime.gameDay} 天 ·{' '}
          {String(currentTime.gameHour).padStart(2, '0')}:00
          {currentTime.gameHour >= 5 && currentTime.gameHour < 18 ? '  ☀ 白天' : '  🌙 夜晚'}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">年份 (LIYAN)</span>
          <input
            type="number"
            min={1}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className={inputCls}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">第 X 天 (1–365)</span>
          <input
            type="number"
            min={1}
            max={365}
            value={day}
            onChange={(e) => setDay(Number(e.target.value))}
            className={inputCls}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-neutral-500">时刻 (0–23)</span>
          <input
            type="number"
            min={0}
            max={23}
            value={hour}
            onChange={(e) => setHour(Number(e.target.value))}
            className={inputCls}
          />
        </label>
        <button
          onClick={onSet}
          disabled={pending}
          className="rounded bg-violet-600 px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {pending ? '设置中…' : '设置时间'}
        </button>
      </div>
      {error && <p className="text-red-600 text-sm">{error}</p>}
    </section>
  );
}

function ImaginationQuotaSection() {
  const twins = useQuery(twinListRef, { limit: 100 }) as Twin[] | undefined;
  const setQuota = useMutation(setTwinImaginationQuotaRef);
  const [selectedId, setSelectedId] = useState('');
  const [quota, setQuota_] = useState(10);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeTwins = (twins ?? []).filter((t) => t.state === 'active');

  const onSet = async () => {
    if (!selectedId) { setError('请先选择一位居民'); return; }
    if (quota < 0) { setError('数值不能为负'); return; }
    setPending(true); setError(null); setResult(null);
    try {
      const res = await setQuota({ twinId: selectedId as any, quota }) as { pseudonym: string; quota: number };
      setResult(`✓ 已将 ${res.pseudonym} 的 imaginationQuota 设为 ${res.quota}`);
    } catch (e) { setError((e as Error).message); }
    finally { setPending(false); }
  };

  return (
    <section className="space-y-3 rounded border p-4 dark:border-neutral-700">
      <h2 className="text-lg font-semibold">想象力份额（imaginationQuota）分配</h2>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        手动给指定居民设置本周剩余份额。每周自动上限为 10，此处可超量或清零。
      </p>
      {twins === undefined && <p className="text-sm">加载中…</p>}
      {activeTwins.length === 0 && twins !== undefined && (
        <p className="text-sm text-neutral-500">没有 active 状态的居民。</p>
      )}
      {activeTwins.length > 0 && (
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-neutral-500">选择居民</span>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded border px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <option value="">-- 请选择 --</option>
              {activeTwins.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.pseudonym}
                  {t.isSynthetic ? ' (AI)' : ' (学生)'}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-neutral-500">份额数值</span>
            <input
              type="number"
              min={0}
              value={quota}
              onChange={(e) => setQuota_(Number(e.target.value))}
              className="w-24 rounded border px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
          </label>
          <button
            onClick={onSet}
            disabled={pending || !selectedId}
            className="rounded bg-teal-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {pending ? '设置中…' : '设置份额'}
          </button>
        </div>
      )}
      {result && <p className="text-sm text-green-600">{result}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  );
}

// ─── Types shared between sections ────────────────────────────────────────────
type ImaginationLog = {
  _id: string;
  twinName: string;
  source: 'auto' | 'forced';
  steps: { q: string; a: string }[];
  outcome: 'placed' | 'declined' | 'skipped';
  result?: { style: string; item: string; x: number; y: number; width: number; height: number };
  createdAt: number;
};

// ─── 强制想象 ──────────────────────────────────────────────────────────────────
function ForceImaginationSection() {
  const twins = useQuery(twinListRef, { limit: 100 }) as Twin[] | undefined;
  const forceImagination = useMutation(forceImaginationRef);
  const clearObjects = useMutation(clearUtopiaObjectsRef);
  const [selectedId, setSelectedId] = useState('');
  const [pending, setPending] = useState(false);
  const [clearPending, setClearPending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onClearAll = async () => {
    if (!window.confirm('确定清除理想国所有物品？此操作不可撤销。')) return;
    setClearPending(true); setError(null); setResult(null);
    try {
      const res = await clearObjects({}) as { deleted: number };
      setResult(`✓ 已清除 ${res.deleted} 件物品`);
    } catch (e) { setError((e as Error).message); }
    finally { setClearPending(false); }
  };

  const activeTwins = (twins ?? []).filter((t) => t.state === 'active');

  const onForce = async () => {
    if (!selectedId) { setError('请先选择一位居民'); return; }
    setPending(true); setError(null); setResult(null);
    try {
      const res = await forceImagination({ twinId: selectedId as any }) as { pseudonym: string };
      setResult(`✓ 已为 ${res.pseudonym} 触发强制想象，日志将在几秒内出现`);
    } catch (e) { setError((e as Error).message); }
    finally { setPending(false); }
  };

  return (
    <section className="space-y-3 rounded border p-4 dark:border-neutral-700">
      <h2 className="text-lg font-semibold">强制想象</h2>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        绕过配额检查，立即触发指定居民的 5 步 LLM 想象链。思考路径会记录在下方日志区。
      </p>
      {twins === undefined && <p className="text-sm">加载中…</p>}
      {activeTwins.length === 0 && twins !== undefined && (
        <p className="text-sm text-neutral-500">没有 active 状态的居民。</p>
      )}
      {activeTwins.length > 0 && (
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-neutral-500">选择居民</span>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded border px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <option value="">-- 请选择 --</option>
              {activeTwins.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.pseudonym}{t.isSynthetic ? ' (AI)' : ' (学生)'}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={onForce}
            disabled={pending || !selectedId}
            className="rounded bg-rose-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {pending ? '调度中…' : '强制想象'}
          </button>
        </div>
      )}
      <div className="border-t pt-3 dark:border-neutral-700">
        <button
          onClick={onClearAll}
          disabled={clearPending}
          className="rounded bg-neutral-700 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
        >
          {clearPending ? '清除中…' : '🗑 清除所有理想国物品'}
        </button>
      </div>
      {result && <p className="text-sm text-green-600">{result}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  );
}

// ─── 想象日志 ──────────────────────────────────────────────────────────────────
function ImaginationLogsSection() {
  const logs = useQuery(recentImaginationLogsRef, { limit: 30 }) as ImaginationLog[] | undefined;
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section className="space-y-3 rounded border p-4 dark:border-neutral-700">
      <h2 className="text-lg font-semibold">想象日志（最近 30 条）</h2>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        自动想象和强制想象均会记录。点击展开查看每步 LLM 思考路径。
      </p>
      {logs === undefined && <p className="text-sm">加载中…</p>}
      {logs && logs.length === 0 && <p className="text-sm text-neutral-500">暂无记录。</p>}
      {logs && logs.length > 0 && (
        <ul className="space-y-1">
          {logs.map((log) => {
            const isOpen = openId === log._id;
            const ts = new Date(log.createdAt).toLocaleString();
            const outcomeLabel =
              log.outcome === 'placed' ? '✓ 放置'
              : log.outcome === 'declined' ? '✗ 拒绝'
              : '— 跳过';
            const outcomeColor =
              log.outcome === 'placed' ? 'text-green-600'
              : log.outcome === 'declined' ? 'text-amber-500'
              : 'text-neutral-400';
            return (
              <li key={log._id} className="rounded border dark:border-neutral-700 overflow-hidden">
                <button
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-neutral-50 dark:hover:bg-neutral-800"
                  onClick={() => setOpenId(isOpen ? null : log._id)}
                >
                  <span className={`font-mono text-xs px-1 rounded ${log.source === 'forced' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'}`}>
                    {log.source === 'forced' ? '强制' : '自动'}
                  </span>
                  <span className="font-medium">{log.twinName}</span>
                  <span className={`text-xs ${outcomeColor}`}>{outcomeLabel}</span>
                  {log.result && (
                    <span className="text-xs text-neutral-400 ml-1">
                      [{log.result.style}] {log.result.item} ({log.result.x},{log.result.y})
                    </span>
                  )}
                  <span className="ml-auto text-xs text-neutral-400">{ts}</span>
                  <span className="text-xs">{isOpen ? '▼' : '▶'}</span>
                </button>
                {isOpen && (
                  <div className="border-t dark:border-neutral-700 px-3 py-2 space-y-2 bg-neutral-50 dark:bg-neutral-900">
                    {log.steps.length === 0 && (
                      <p className="text-xs text-neutral-400">（无对话步骤）</p>
                    )}
                    {log.steps.map((step, i) => (
                      <div key={i} className="text-xs space-y-0.5">
                        <div className="text-neutral-500">
                          <span className="font-semibold text-neutral-600 dark:text-neutral-300">Q{i + 1}：</span>
                          {step.q}
                        </div>
                        <div className="ml-4 text-neutral-800 dark:text-neutral-200 bg-white dark:bg-neutral-800 rounded px-2 py-1">
                          {step.a}
                        </div>
                      </div>
                    ))}
                    {log.result && (
                      <div className="mt-2 text-xs rounded bg-green-50 dark:bg-green-950/30 px-2 py-1 text-green-700 dark:text-green-300">
                        最终放置：[{log.result.style}] {log.result.item}
                        &nbsp;@&nbsp;({log.result.x}, {log.result.y})&nbsp;
                        尺寸 {log.result.width}×{log.result.height}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function TownEventSection() {
  const defaultWorld = useQuery(defaultWorldStatusRef, {}) as
    | { worldId: string }
    | null
    | undefined;
  const event = useQuery(
    townEventRef,
    defaultWorld ? { worldId: defaultWorld.worldId } : 'skip',
  ) as
    | { eventText: string; setAt: number; agentsAffected: number }
    | null
    | undefined;
  const setEvent = useMutation(setEventRef);
  const clearEvent = useMutation(clearEventRef);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!defaultWorld) return null;

  const onSet = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setPending(true); setError(null);
    try {
      await setEvent({ worldId: defaultWorld.worldId, eventText: draft.trim() });
      setDraft('');
    } catch (err) { setError((err as Error).message); }
    finally { setPending(false); }
  };
  const onClear = async () => {
    setPending(true); setError(null);
    try { await clearEvent({ worldId: defaultWorld.worldId }); }
    catch (err) { setError((err as Error).message); }
    finally { setPending(false); }
  };

  return (
    <section className="space-y-3 rounded border p-4 dark:border-neutral-700">
      <h2 className="text-lg font-semibold">小镇事件（全局开关）</h2>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        在所有 AI 的人设前面加一段背景。大概 30 秒后，下一轮对话就会带上。
      </p>
      {event && (
        <div className="rounded bg-amber-50 p-3 text-sm dark:bg-amber-950/30">
          <div className="font-semibold">当前事件：</div>
          <div className="italic">"{event.eventText}"</div>
          <div className="mt-1 text-neutral-500">
            {new Date(event.setAt).toLocaleTimeString()} 设的 · 影响 {event.agentsAffected} 位 AI
          </div>
        </div>
      )}
      <form onSubmit={onSet} className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="例：下雨了 / 来了个陌生人 / 学校着火了"
          className="flex-1 rounded border px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        />
        <button
          type="submit"
          disabled={pending || !draft.trim()}
          className="rounded bg-amber-600 px-3 py-2 text-sm text-white disabled:opacity-50"
        >
          设置
        </button>
        <button
          type="button"
          onClick={onClear}
          disabled={pending || !event}
          className="rounded border px-3 py-2 text-sm disabled:opacity-50 dark:border-neutral-600"
        >
          清除
        </button>
      </form>
      {error && <p className="text-red-600">{error}</p>}
    </section>
  );
}

function TwinsSection() {
  const twins = useQuery(twinListRef, { limit: 50 }) as Twin[] | undefined;
  const promote = useMutation(promoteRef);
  const leaveTwins = useMutation(leaveTwinsRef);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'student' | 'synthetic'>('all');
  const [hideSuspended, setHideSuspended] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkPending, setBulkPending] = useState(false);

  const onPromote = async (twinId: string) => {
    setPendingId(twinId); setError(null);
    try {
      await promote({ twinId });
    } catch (e) { setError((e as Error).message); }
    finally { setPendingId(null); }
  };

  const filtered = (twins ?? []).filter((t) => {
    if (hideSuspended && t.state === 'suspended') return false;
    if (filter === 'student') return !t.isSynthetic && t.state === 'active';
    if (filter === 'synthetic') return t.isSynthetic;
    return true;
  });

  const toggle = (twinId: string) => {
    const next = new Set(selected);
    if (next.has(twinId)) next.delete(twinId); else next.add(twinId);
    setSelected(next);
  };
  const toggleAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((t) => t._id)));
    }
  };
  const onBulkLeave = async () => {
    if (selected.size === 0) return;
    setBulkPending(true); setError(null);
    try {
      const res = await leaveTwins({ twinIds: Array.from(selected) as any });
      setSelected(new Set());
      const n = (res as { leavesIssued?: number })?.leavesIssued ?? 0;
      setError(n > 0 ? null : '没有匹配的活跃 player；可能已经不在小镇里了');
    } catch (e) { setError((e as Error).message); }
    finally { setBulkPending(false); }
  };

  const FILTER_LABEL: Record<typeof filter, string> = {
    all: '全部',
    student: '学生',
    synthetic: 'AI 合成',
  };

  const allSelected = filtered.length > 0 && selected.size === filtered.length;

  return (
    <section className="space-y-3 rounded border p-4 dark:border-neutral-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          数字分身（{filtered.length}{twins ? ` / 共 ${twins.length}` : ''}）
        </h2>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {(['all', 'student', 'synthetic'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded px-2 py-1 ${filter === f ? 'bg-neutral-200 dark:bg-neutral-700' : ''}`}
            >
              {FILTER_LABEL[f]}
            </button>
          ))}
          <label className="flex items-center gap-1 ml-2 cursor-pointer">
            <input
              type="checkbox"
              checked={hideSuspended}
              onChange={(e) => setHideSuspended(e.target.checked)}
            />
            隐藏 suspended
          </label>
        </div>
      </div>
      {selected.size > 0 && (
        <div className="flex items-center gap-2 rounded bg-amber-50 dark:bg-amber-950/40 p-2 text-sm">
          <span>已选 {selected.size} 个</span>
          <button
            onClick={onBulkLeave}
            disabled={bulkPending}
            className="rounded bg-red-600 px-3 py-1 text-white text-xs disabled:opacity-50"
          >
            {bulkPending ? '处理中…' : '退出小镇'}
          </button>
          <button
            onClick={() => setSelected(new Set())}
            className="rounded border px-3 py-1 text-xs"
          >
            清空选择
          </button>
        </div>
      )}
      {twins === undefined && <p>加载中…</p>}
      {twins && twins.length === 0 && <p className="text-neutral-500">还没有数字分身。</p>}
      {filtered.length > 0 && (
        <table className="w-full text-sm">
          <thead className="text-left text-neutral-500">
            <tr>
              <th className="py-1 w-8">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  title="全选 / 取消全选"
                />
              </th>
              <th className="py-1">化名</th>
              <th className="py-1">状态</th>
              <th className="py-1">来源</th>
              <th className="py-1">卡片</th>
              <th className="py-1">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={t._id} className="border-t dark:border-neutral-800">
                <td className="py-2">
                  <input
                    type="checkbox"
                    checked={selected.has(t._id)}
                    onChange={() => toggle(t._id)}
                  />
                </td>
                <td className="py-2">{t.pseudonym}</td>
                <td className="py-2">
                  <span className={
                    t.state === 'active' ? 'text-green-600' :
                    t.state === 'rejected' ? 'text-red-600' :
                    'text-neutral-500'
                  }>{t.state}</span>
                </td>
                <td className="py-2 text-neutral-500">
                  {t.isSynthetic ? 'AI 合成' : '学生'}
                </td>
                <td className="py-2">{t.hasCard ? '✓' : '—'}</td>
                <td className="py-2">
                  <button
                    onClick={() => onPromote(t._id)}
                    disabled={pendingId === t._id || t.state !== 'active' || !t.hasCard}
                    className="rounded bg-indigo-600 px-2 py-1 text-xs text-white disabled:opacity-50"
                  >
                    {pendingId === t._id ? '...' : '放进小镇'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {error && <p className="text-red-600">{error}</p>}
    </section>
  );
}

function DungeonsSection() {
  const interactions = useQuery(activeInteractionsRef, {}) as Interaction[] | undefined;
  const defaultWorld = useQuery(defaultWorldStatusRef, {}) as
    | { worldId: string }
    | null
    | undefined;
  const townAgents = useQuery(
    townAgentsRef,
    defaultWorld ? { worldId: defaultWorld.worldId } : 'skip',
  ) as TownAgent[] | undefined;
  const startDungeon = useMutation(startDungeonRef);
  const cancel = useMutation(cancelInteractionRef);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [seed, setSeed] = useState('');
  const [gameType, setGameType] = useState('werewolf');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastStarted, setLastStarted] = useState<string | null>(null);

  const toggle = (playerId: string) => {
    const next = new Set(selected);
    if (next.has(playerId)) next.delete(playerId);
    else next.add(playerId);
    setSelected(next);
  };

  const onStartDungeon = async () => {
    if (!defaultWorld) { setError('No default world'); return; }
    setPending(true); setError(null); setLastStarted(null);
    try {
      const args: Record<string, unknown> = {
        worldId: defaultWorld.worldId,
        type: gameType,
        playerIds: Array.from(selected),
      };
      const trimmedSeed = seed.trim();
      if (trimmedSeed) args.seed = parseInt(trimmedSeed, 10);
      const result = (await startDungeon(args)) as { interactionId: string };
      setLastStarted(result.interactionId);
      setSelected(new Set());
    } catch (e) { setError((e as Error).message); }
    finally { setPending(false); }
  };

  const onCancel = async (id: string) => {
    setPending(true); setError(null);
    try { await cancel({ interactionId: id, reason: 'dashboard cancel' }); }
    catch (e) { setError((e as Error).message); }
    finally { setPending(false); }
  };

  const availableAgents = (townAgents ?? []).filter((a) => !a.inDungeon);
  const inDungeonAgents = (townAgents ?? []).filter((a) => a.inDungeon);

  return (
    <section className="space-y-3 rounded border p-4 dark:border-neutral-700">
      <h2 className="text-lg font-semibold">副本（小游戏）</h2>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-neutral-500">进行中 / 近期</h3>
        {interactions === undefined && <p>加载中…</p>}
        {interactions && interactions.length === 0 && (
          <p className="text-neutral-500">还没有副本。</p>
        )}
        {interactions && interactions.length > 0 && (
          <table className="w-full text-sm">
            <thead className="text-left text-neutral-500">
              <tr>
                <th className="py-1">类型</th>
                <th className="py-1">状态</th>
                <th className="py-1">阶段</th>
                <th className="py-1">回合</th>
                <th className="py-1">人数</th>
                <th className="py-1">来源</th>
                <th className="py-1">胜者</th>
                <th className="py-1">操作</th>
              </tr>
            </thead>
            <tbody>
              {interactions.map((i) => (
                <tr key={i._id} className="border-t dark:border-neutral-800">
                  <td className="py-2">{i.type}</td>
                  <td className="py-2">
                    <span className={
                      i.status === 'in_progress' ? 'text-green-600' :
                      i.status === 'ended' ? 'text-neutral-500' :
                      'text-amber-600'
                    }>{
                      i.status === 'in_progress' ? '进行中' :
                      i.status === 'ended' ? '已结束' :
                      i.status
                    }</span>
                  </td>
                  <td className="py-2">{i.phase}</td>
                  <td className="py-2">{i.turnIndex}</td>
                  <td className="py-2">{i.participantCount}</td>
                  <td className="py-2 text-xs">{i.originType === 'dungeon' ? '副本' : '独立'}</td>
                  <td className="py-2">{i.winner ?? '—'}</td>
                  <td className="py-2 space-x-2">
                    <a
                      href={`/dungeons/${i._id}`}
                      className="text-indigo-600 text-xs underline"
                    >
                      围观
                    </a>
                    {i.status === 'in_progress' && (
                      <button
                        onClick={() => onCancel(i._id)}
                        disabled={pending}
                        className="text-red-600 text-xs underline"
                      >
                        取消
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="space-y-2 border-t pt-3 dark:border-neutral-800">
        <h3 className="text-sm font-semibold text-neutral-500">
          开新副本——从小镇里挑 AI 角色
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={gameType}
            onChange={(e) => setGameType(e.target.value)}
            placeholder="werewolf"
            className="rounded border px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <input
            type="text"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            placeholder="随机种子（可选）"
            className="rounded border px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button
            onClick={onStartDungeon}
            disabled={pending || selected.size < 2}
            className="rounded bg-purple-600 px-3 py-1 text-sm text-white disabled:opacity-50"
          >
            {pending ? '…' : `开 ${gameType}（已选 ${selected.size} 人）`}
          </button>
          {selected.size > 0 && (
            <button
              onClick={() => setSelected(new Set())}
              className="text-xs text-neutral-500 underline"
            >
              清空
            </button>
          )}
        </div>
        {lastStarted && (
          <p className="text-sm text-green-600">
            ✓ 已开始！<a href={`/dungeons/${lastStarted}`} className="underline">点击围观 →</a>
          </p>
        )}
        <div className="space-y-1">
          <p className="text-xs text-neutral-500">
            小镇里能选的 AI（{availableAgents.length} 位）。点一下加进来，再点取消。
          </p>
          <div className="flex flex-wrap gap-1">
            {availableAgents.map((a) => (
              <button
                key={a.playerId}
                onClick={() => toggle(a.playerId)}
                title={`${a.playerId} @ (${a.position.x},${a.position.y})`}
                className={`rounded px-2 py-0.5 text-xs ${
                  selected.has(a.playerId)
                    ? 'bg-purple-600 text-white'
                    : 'bg-neutral-100 dark:bg-neutral-800'
                }`}
              >
                {a.name}
              </button>
            ))}
            {availableAgents.length === 0 && (
              <p className="text-xs text-amber-600">
                小镇里还没有 AI 角色。先把数字分身「放进小镇」。
              </p>
            )}
          </div>
          {inDungeonAgents.length > 0 && (
            <p className="text-xs text-neutral-500">
              副本里的（暂时不在镇上）：{inDungeonAgents.map((a) => a.name).join('、')}
            </p>
          )}
        </div>
        {error && <p className="text-red-600 text-sm whitespace-pre-line">{error}</p>}
      </div>
    </section>
  );
}
