// 16-bit side-view race car, drawn on a 32x16 pixel grid.
export default function PixelCar({ color, size = 96, className = "" }: { color: string; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 32 16"
      width={size}
      height={size / 2}
      shapeRendering="crispEdges"
      className={className}
      aria-hidden
    >
      {/* rear wing */}
      <rect x="0" y="3" width="2" height="7" fill="#222" />
      <rect x="0" y="3" width="6" height="2" fill={color} />
      {/* body */}
      <rect x="2" y="8" width="25" height="4" fill={color} />
      <rect x="6" y="7" width="16" height="1" fill={color} />
      <rect x="27" y="9" width="4" height="3" fill={color} />
      {/* shadow stripe */}
      <rect x="2" y="11" width="29" height="1" fill="#000" opacity="0.35" />
      {/* number plate */}
      <rect x="19" y="8" width="4" height="3" fill="#fff" />
      <rect x="20" y="9" width="2" height="1" fill="#000" />
      {/* cockpit + helmet */}
      <rect x="12" y="5" width="7" height="2" fill="#111" />
      <rect x="14" y="3" width="4" height="3" fill="#ffe600" />
      <rect x="16" y="4" width="2" height="1" fill="#00e5ff" />
      {/* front wing */}
      <rect x="27" y="12" width="5" height="1" fill="#222" />
      {/* wheels */}
      <rect x="4" y="10" width="6" height="6" fill="#0a0a0a" />
      <rect x="6" y="12" width="2" height="2" fill="#777" />
      <rect x="21" y="10" width="6" height="6" fill="#0a0a0a" />
      <rect x="23" y="12" width="2" height="2" fill="#777" />
    </svg>
  );
}
