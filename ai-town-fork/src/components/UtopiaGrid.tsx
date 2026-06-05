import { useRef, useState, useEffect } from 'react';
import { useQuery } from 'convex/react';

/* eslint-disable @typescript-eslint/no-explicit-any */
const utopiaObjectsRef = 'ours/queries/utopiaObjects:default' as any;
/* eslint-enable @typescript-eslint/no-explicit-any */

type UtopiaObject = {
  _id: string;
  x: number;
  y: number;
  style: string;
  assetName: string;
  width: number;
  height: number;
  declaration?: string;
  creatorTwinId: string;
  twinName?: string;
};

// 100×100 grid — each cell maps to one (x, y) coordinate.
// Items are rendered as absolute-positioned images scaled to width×height cells.
// Grid lines are drawn via CSS background pattern (no DOM cells → fast render).
// Left-mouse drag pans; scroll wheel zooms (0.5× – 4×).
export function UtopiaGrid({ onBack }: { onBack: () => void }) {
  const objects = useQuery(utopiaObjectsRef, {}) as UtopiaObject[] | undefined;
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [cellSize, setCellSize] = useState(7); // px per grid cell

  // Pan + zoom state
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const lastMouse = useRef({ x: 0, y: 0 });

  // Responsive: fill the shorter side of the container, max 800px.
  useEffect(() => {
    const el = containerRef.current?.parentElement;
    if (!el) return;
    const s = Math.min(el.clientWidth, el.clientHeight, 800);
    setCellSize(s / 100);
  }, []);

  // Non-passive wheel listener — zoom toward cursor position.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const factor = 1 - e.deltaY * 0.001;
      setScale((prev) => {
        const next = Math.max(0.5, Math.min(4, prev * factor));
        // Shift pan so the point under the cursor stays fixed.
        const rect = el.getBoundingClientRect();
        const cx = e.clientX - rect.left - rect.width / 2;
        const cy = e.clientY - rect.top - rect.height / 2;
        setPan((p) => ({
          x: cx - (cx - p.x) * (next / prev),
          y: cy - (cy - p.y) * (next / prev),
        }));
        return next;
      });
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, []);

  // Pan handlers (left-mouse drag).
  const onMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    setDragging(true);
    lastMouse.current = { x: e.clientX, y: e.clientY };
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastMouse.current.x;
    const dy = e.clientY - lastMouse.current.y;
    lastMouse.current = { x: e.clientX, y: e.clientY };
    setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
  };

  const onMouseUp = () => setDragging(false);

  const gridSize = cellSize * 100;

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center bg-gray-950 select-none"
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      {/* Back button */}
      <button
        onClick={onBack}
        className="absolute top-3 left-3 z-10 rounded bg-black/70 border border-white/20 px-3 py-1 text-sm text-white hover:bg-black/90"
        style={{ pointerEvents: 'auto' }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        ← 返回小镇
      </button>

      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 text-xs text-white/50 pointer-events-none">
        LIYAN 理想国共建空间 · {(objects ?? []).length} 件物品
      </div>

      {/* Pan + zoom wrapper */}
      <div
        ref={wrapperRef}
        onMouseDown={onMouseDown}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transformOrigin: 'center center',
          transition: dragging ? 'none' : 'transform 0.04s ease-out',
          flexShrink: 0,
          cursor: dragging ? 'grabbing' : 'grab',
        }}
      >
        {/* Grid canvas — isolation:isolate gives it its own stacking context so
             z-indices between grass (z=1) and objects (z=3) are always resolved
             within this element, regardless of transforms on the wrapper above. */}
        <div
          ref={containerRef}
          style={{
            position: 'relative',
            isolation: 'isolate',
            width: gridSize,
            height: gridSize,
            flexShrink: 0,
            backgroundColor: '#0d0d1a',
            border: '1px solid rgba(255,255,255,0.15)',
            overflow: 'hidden',
          }}
        >
          {/* Grass lawn background — z-index 1 (above the CSS backgroundImage) */}
          <img
            src="/assets/grass lawn.png"
            alt=""
            draggable={false}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              imageRendering: 'pixelated',
              zIndex: 1,
              pointerEvents: 'none',
            }}
          />

          {/* Grid lines overlay — z-index 2, drawn above grass */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              pointerEvents: 'none',
              backgroundImage: [
                'linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
                'linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)',
              ].join(','),
              backgroundSize: `${cellSize}px ${cellSize}px`,
            }}
          />

          {/* Utopia objects — z-index 3, always above grass and grid lines */}
          {(objects ?? []).map((obj) => (
            <div
              key={obj._id}
              title={`${obj.twinName ?? ''} · ${obj.assetName}`}
              style={{
                position: 'absolute',
                left: obj.x * cellSize,
                top: obj.y * cellSize,
                width: obj.width * cellSize,
                height: obj.height * cellSize,
                zIndex: 3,
                pointerEvents: 'none',
              }}
            >
              <img
                src={`/assets/utopia-assets/${encodeURIComponent(obj.style)}/${encodeURIComponent(obj.assetName)}.png`}
                alt={obj.assetName}
                style={{ width: '100%', height: '100%', objectFit: 'fill', imageRendering: 'pixelated', display: 'block' }}
                draggable={false}
                onError={(e) => {
                  // Fallback: show a coloured label so the item is always visible
                  const t = e.currentTarget;
                  t.style.display = 'none';
                  const box = t.parentElement;
                  if (box && !box.querySelector('.err-label')) {
                    const lbl = document.createElement('div');
                    lbl.className = 'err-label';
                    lbl.style.cssText =
                      'width:100%;height:100%;display:flex;align-items:center;justify-content:center;' +
                      'background:rgba(255,100,100,0.5);font-size:9px;color:#fff;text-align:center;word-break:break-all;padding:2px;box-sizing:border-box;';
                    lbl.textContent = obj.assetName;
                    box.appendChild(lbl);
                  }
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
