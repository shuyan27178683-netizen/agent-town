// Entry building for the Utopia co-creation space.
// Uses position:fixed so it stays at the visual center of the game canvas
// regardless of Pixi viewport pan or zoom.
// Size: 144px (80% larger than original 80px).
export function UtopiaPortal({ onOpen }: { onOpen: () => void }) {
  return (
    <div
      onClick={onOpen}
      title="点击进入理想国"
      className="cursor-pointer select-none"
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        zIndex: 25,
        pointerEvents: 'auto',
      }}
    >
      <img
        src="/assets/utopia-portal.png"
        alt="理想国入口"
        style={{ width: 144, height: 144, imageRendering: 'pixelated', display: 'block' }}
        draggable={false}
      />
      <div
        style={{
          textAlign: 'center',
          fontSize: 11,
          color: 'rgba(255,255,255,0.9)',
          background: 'rgba(0,0,0,0.55)',
          borderRadius: 4,
          padding: '1px 6px',
          marginTop: 2,
        }}
      >
        理想国
      </div>
    </div>
  );
}
