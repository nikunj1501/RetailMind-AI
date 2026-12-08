import React from 'react';

/**
 * 1. Topographic Elevation / Contour Line Pattern
 * Represents inventory density, spatial aisle mapping, and shelf topography.
 */
export function ContourTopographyPattern({ className = '' }) {
  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0A0A0A] flex items-center justify-center select-none ${className}`}>
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full opacity-60 transition-transform duration-700 hover:scale-105"
      >
        <defs>
          <radialGradient id="contourGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        
        {/* Ambient Center Glow */}
        <circle cx="200" cy="150" r="130" fill="url(#contourGlow)" />

        {/* Contour Wave Curves */}
        <path d="M-50,60 C80,40 120,180 200,120 C280,60 320,160 450,140" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.3" fill="none" />
        <path d="M-50,90 C70,70 130,200 200,140 C270,80 330,190 450,160" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.4" fill="none" />
        <path d="M-50,120 C90,100 140,220 200,160 C260,100 340,210 450,180" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.6" strokeDasharray="4 4" fill="none" />
        <path d="M-50,150 C100,130 150,240 200,180 C250,120 350,230 450,200" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.45" fill="none" />
        <path d="M-50,180 C110,160 160,260 200,200 C240,140 360,250 450,220" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.35" fill="none" />
        <path d="M-50,210 C120,190 170,280 200,220 C230,160 370,270 450,240" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.25" fill="none" />

        {/* Closed Topographic Elevation Rings */}
        <ellipse cx="200" cy="140" rx="90" ry="45" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.3" fill="none" />
        <ellipse cx="205" cy="138" rx="65" ry="32" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.45" fill="none" />
        <ellipse cx="208" cy="136" rx="40" ry="20" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.7" fill="none" />
        <circle cx="210" cy="135" r="3.5" fill="#ffffff" />

        {/* Crosshair Target */}
        <line x1="210" y1="120" x2="210" y2="150" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.5" />
        <line x1="195" y1="135" x2="225" y2="135" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.5" />
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
    </div>
  );
}

/**
 * 2. Barcode Frequency & Waveform Spectrogram Pattern
 * Represents high-velocity POS scanning, laser checkout frequencies, and SKU registers.
 */
export function BarcodeWaveformPattern({ className = '' }) {
  const bars = [
    2, 1, 4, 1, 3, 2, 6, 1, 2, 4, 1, 8, 2, 3, 1, 5, 2, 1, 4, 3, 2, 6, 1, 3, 2, 5, 1, 4, 2, 7, 1, 3, 2, 4, 1, 6, 2, 3
  ];

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0A0A0A] flex flex-col justify-between p-5 select-none ${className}`}>
      
      {/* Center Barcode Line Spectrum */}
      <div className="relative my-auto flex items-center justify-center gap-1 sm:gap-1.5 h-32 px-4">
        {bars.map((w, i) => (
          <div
            key={i}
            style={{ width: `${w}px` }}
            className={`h-full rounded-xs transition-all duration-300 ${
              i % 5 === 0 
                ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)]' 
                : i % 2 === 0 
                ? 'bg-zinc-400' 
                : 'bg-zinc-700'
            }`}
          />
        ))}

        {/* Laser Scanner Horizontal Red/White Line Simulation */}
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[1.5px] bg-white shadow-[0_0_12px_#ffffff] z-10" />
        <div className="absolute left-1/4 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#ffffff] z-20" />
      </div>

      {/* Barcode Number */}
      <div className="flex items-center justify-center font-mono text-[10px] text-zinc-400 border-t border-white/10 pt-2 z-10">
        <span>8 901030 829104</span>
      </div>

      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80 pointer-events-none" />
    </div>
  );
}

/**
 * 3. Supply Chain Transit Mesh & Routing Graph Pattern
 * Represents vendor logistics, multi-node routing, and autonomous carrier transit.
 */
export function SupplyChainMeshPattern({ className = '' }) {
  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0A0A0A] flex items-center justify-center select-none ${className}`}>
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full opacity-70 transition-transform duration-700 hover:scale-105"
      >
        {/* Background Coordinate Grid Lines */}
        <line x1="50" y1="0" x2="50" y2="300" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.08" />
        <line x1="150" y1="0" x2="150" y2="300" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.08" />
        <line x1="250" y1="0" x2="250" y2="300" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.08" />
        <line x1="350" y1="0" x2="350" y2="300" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.08" />

        <line x1="0" y1="60" x2="400" y2="60" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.08" />
        <line x1="0" y1="150" x2="400" y2="150" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.08" />
        <line x1="0" y1="240" x2="400" y2="240" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.08" />

        {/* Transit Vector Flow Lines */}
        <path d="M50,80 L160,140 L280,90 L350,180" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.5" strokeDasharray="6 4" fill="none" />
        <path d="M70,220 L160,140 L260,220 L350,180" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.35" fill="none" />
        <path d="M160,140 L240,150 L350,180" stroke="#ffffff" strokeWidth="2" strokeOpacity="0.8" fill="none" />

        {/* Primary Hub Node (Center) */}
        <circle cx="160" cy="140" r="16" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.3" fill="none" />
        <circle cx="160" cy="140" r="8" fill="#ffffff" />
        <circle cx="160" cy="140" r="4" fill="#000000" />

        {/* Waypoint Nodes */}
        <circle cx="50" cy="80" r="5" stroke="#ffffff" strokeWidth="1.5" fill="#0A0A0A" />
        <circle cx="70" cy="220" r="5" stroke="#ffffff" strokeWidth="1.5" fill="#0A0A0A" />
        <circle cx="280" cy="90" r="6" stroke="#ffffff" strokeWidth="1.5" fill="#ffffff" />
        <circle cx="260" cy="220" r="5" stroke="#ffffff" strokeWidth="1.5" fill="#0A0A0A" />
        
        {/* Receiving Dock Node (Destination) */}
        <rect x="340" y="170" width="20" height="20" rx="4" stroke="#ffffff" strokeWidth="1.5" fill="#ffffff" />
        <rect x="346" y="176" width="8" height="8" rx="2" fill="#000000" />
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
    </div>
  );
}

/**
 * 4. Concentric Gyroscopic Reticle & Governance Rings Pattern
 * Represents human oversight, precision guardrails, and explainable models.
 */
export function ConcentricGyroscopicPattern({ className = '' }) {
  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0A0A0A] flex items-center justify-center select-none ${className}`}>
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full opacity-70 transition-transform duration-700 hover:scale-105"
      >
        {/* Core Concentric Circles */}
        <circle cx="200" cy="150" r="110" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.15" />
        <circle cx="200" cy="150" r="85" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.25" strokeDasharray="6 6" />
        <circle cx="200" cy="150" r="60" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.45" />
        <circle cx="200" cy="150" r="38" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.6" strokeDasharray="3 3" />
        <circle cx="200" cy="150" r="18" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.8" fill="#ffffff" fillOpacity="0.05" />
        <circle cx="200" cy="150" r="4" fill="#ffffff" />

        {/* Tilted Ellipse Orbits */}
        <ellipse cx="200" cy="150" rx="120" ry="45" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.3" transform="rotate(-25 200 150)" />
        <ellipse cx="200" cy="150" rx="120" ry="45" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.2" transform="rotate(35 200 150)" />

        {/* Crosshair Precision Reticles */}
        <line x1="200" y1="20" x2="200" y2="280" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.3" strokeDasharray="4 4" />
        <line x1="70" y1="150" x2="330" y2="150" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.3" strokeDasharray="4 4" />

        {/* Reticle Corner Ticks */}
        <path d="M185,135 L185,140 L190,140" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.8" fill="none" />
        <path d="M215,135 L215,140 L210,140" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.8" fill="none" />
        <path d="M185,165 L185,160 L190,160" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.8" fill="none" />
        <path d="M215,165 L215,160 L210,160" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.8" fill="none" />
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
    </div>
  );
}

/**
 * 5. Hexagonal Honeycomb Lattice Pattern
 * Represents modular warehouse bins, SKU pallet clusters, and structural packing efficiency.
 */
export function HexagonalHoneycombLatticePattern({ className = '' }) {
  const hexagons = [
    { cx: 80, cy: 75, r: 28, active: false },
    { cx: 135, cy: 75, r: 28, active: false },
    { cx: 190, cy: 75, r: 28, active: true },
    { cx: 245, cy: 75, r: 28, active: false },
    { cx: 300, cy: 75, r: 28, active: false },

    { cx: 52, cy: 125, r: 28, active: false },
    { cx: 107, cy: 125, r: 28, active: false },
    { cx: 162, cy: 125, r: 28, active: true },
    { cx: 217, cy: 125, r: 28, active: false },
    { cx: 272, cy: 125, r: 28, active: false },
    { cx: 327, cy: 125, r: 28, active: false },

    { cx: 80, cy: 175, r: 28, active: false },
    { cx: 135, cy: 175, r: 28, active: true },
    { cx: 190, cy: 175, r: 28, active: false },
    { cx: 245, cy: 175, r: 28, active: false },
    { cx: 300, cy: 175, r: 28, active: false },

    { cx: 107, cy: 225, r: 28, active: false },
    { cx: 162, cy: 225, r: 28, active: false },
    { cx: 217, cy: 225, r: 28, active: true },
    { cx: 272, cy: 225, r: 28, active: false },
  ];

  // Helper to generate regular hexagon path points
  const getHexPoints = (cx, cy, r) => {
    const points = [];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 6;
      points.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
    }
    return points.join(' ');
  };

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0A0A0A] flex items-center justify-center select-none ${className}`}>
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full opacity-70 transition-transform duration-700 hover:scale-105"
      >
        <defs>
          <radialGradient id="hexAmbient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="200" cy="150" r="140" fill="url(#hexAmbient)" />

        {hexagons.map((h, i) => (
          <g key={i}>
            <polygon
              points={getHexPoints(h.cx, h.cy, h.r)}
              stroke="#ffffff"
              strokeWidth={h.active ? "1.5" : "0.75"}
              strokeOpacity={h.active ? "0.85" : "0.18"}
              fill={h.active ? "#ffffff" : "#0A0A0A"}
              fillOpacity={h.active ? "0.1" : "0.5"}
            />
            {h.active && (
              <circle cx={h.cx} cy={h.cy} r="4" fill="#ffffff" />
            )}
          </g>
        ))}
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
    </div>
  );
}

/**
 * 6. Isometric Warehouse & Aisle Grid Pattern
 * 3D isometric axonometric grid of supermarket shelving aisles, pallet racks, and transit coordinates.
 */
export function IsometricWarehouseGridPattern({ className = '' }) {
  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0A0A0A] flex items-center justify-center select-none ${className}`}>
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full opacity-65 transition-transform duration-700 hover:scale-105"
      >
        {/* Isometric Grid Lines */}
        {[-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((i) => (
          <React.Fragment key={`iso-${i}`}>
            <line
              x1={i * 50 - 50}
              y1="320"
              x2={i * 50 + 250}
              y2="-20"
              stroke="#ffffff"
              strokeWidth="0.6"
              strokeOpacity="0.12"
            />
            <line
              x1={i * 50 + 250}
              y1="320"
              x2={i * 50 - 50}
              y2="-20"
              stroke="#ffffff"
              strokeWidth="0.6"
              strokeOpacity="0.12"
            />
          </React.Fragment>
        ))}

        {/* Isometric 3D Shelving Rack Wireframe Blocks */}
        {/* Block 1 (Aisle Left) */}
        <g stroke="#ffffff" strokeWidth="1" fill="#0A0A0A" fillOpacity="0.6">
          {/* Top Face */}
          <polygon points="120,130 160,110 200,130 160,150" strokeOpacity="0.6" fillOpacity="0.2" fill="#ffffff" />
          {/* Left Face */}
          <polygon points="120,130 160,150 160,200 120,180" strokeOpacity="0.4" />
          {/* Right Face */}
          <polygon points="160,150 200,130 200,180 160,200" strokeOpacity="0.8" fillOpacity="0.15" fill="#ffffff" />
        </g>

        {/* Block 2 (Aisle Center High-Bay Rack) */}
        <g stroke="#ffffff" strokeWidth="1.2" fill="#0A0A0A">
          {/* Top Face */}
          <polygon points="200,80 240,60 280,80 240,100" strokeOpacity="0.85" fillOpacity="0.3" fill="#ffffff" />
          {/* Left Face */}
          <polygon points="200,80 240,100 240,170 200,150" strokeOpacity="0.5" />
          {/* Right Face */}
          <polygon points="240,100 280,80 280,150 240,170" strokeOpacity="0.9" fillOpacity="0.25" fill="#ffffff" />
          {/* Internal Shelf Tier Division Lines */}
          <line x1="200" y1="115" x2="240" y2="135" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.4" strokeDasharray="3 3" />
          <line x1="240" y1="135" x2="280" y2="115" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.5" strokeDasharray="3 3" />
        </g>

        {/* Coordinate Marker Dots & Waypoints */}
        <circle cx="160" cy="150" r="3" fill="#ffffff" />
        <circle cx="240" cy="100" r="3" fill="#ffffff" />
        
        {/* Directional Floor Guidance Arrow */}
        <path d="M90,210 L140,235 L170,220" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.7" strokeDasharray="5 3" fill="none" />
        <circle cx="170" cy="220" r="2.5" fill="#ffffff" />
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
    </div>
  );
}

/**
 * 7. Sine Pulse Spectrogram & Sales Velocity Waveform Pattern
 * Continuous wave mathematical harmonics representing sales velocity, peak hour surges, and demand frequencies.
 */
export function SinePulseSpectrogramPattern({ className = '' }) {
  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0A0A0A] flex items-center justify-center select-none ${className}`}>
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full opacity-70 transition-transform duration-700 hover:scale-105"
      >
        {/* Background Grid Horizontal Lines */}
        <line x1="30" y1="80" x2="370" y2="80" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.1" />
        <line x1="30" y1="150" x2="370" y2="150" stroke="#ffffff" strokeWidth="0.75" strokeOpacity="0.2" strokeDasharray="2 2" />
        <line x1="30" y1="220" x2="370" y2="220" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.1" />

        {/* Sine Wave 1 - Baseline Velocity */}
        <path
          d="M30,150 Q70,70 110,150 T190,150 T270,150 T350,150"
          stroke="#ffffff"
          strokeWidth="1.2"
          strokeOpacity="0.3"
          fill="none"
        />

        {/* Sine Wave 2 - Peak Demand Harmonic */}
        <path
          d="M30,150 Q60,40 100,150 T170,150 T240,150 T310,150 T370,150"
          stroke="#ffffff"
          strokeWidth="1.8"
          strokeOpacity="0.65"
          fill="none"
        />

        {/* Sine Wave 3 - High Frequency Surge Oscillation */}
        <path
          d="M30,150 C50,110 70,190 90,150 C110,90 130,210 150,150 C170,60 190,240 210,150 C230,100 250,200 270,150 C290,120 310,180 330,150 C350,130 370,170 390,150"
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeOpacity="0.9"
          strokeDasharray="4 3"
          fill="none"
        />

        {/* Peak Amplitude Target Marker */}
        <circle cx="210" cy="65" r="4" fill="#ffffff" />
        <line x1="210" y1="65" x2="210" y2="150" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.6" strokeDasharray="3 3" />

        {/* Vertical Frequency Bars along bottom */}
        {[50, 75, 100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350].map((x, i) => {
          const h = 10 + ((i * 7) % 35);
          return (
            <line
              key={i}
              x1={x}
              y1="250"
              x2={x}
              y2={250 - h}
              stroke="#ffffff"
              strokeWidth="2"
              strokeOpacity={i === 6 ? "0.9" : "0.3"}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
    </div>
  );
}

/**
 * 8. Circuit Board Telemetry & Logic Gate Bus Pattern
 * Micro-electronic PCB bus traces, terminal junctions, and routing paths representing the unified ERP intelligence layer.
 */
export function CircuitBoardTelemetryPattern({ className = '' }) {
  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0A0A0A] flex items-center justify-center select-none ${className}`}>
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full opacity-70 transition-transform duration-700 hover:scale-105"
      >
        {/* Main Central Processor / Engine Pad */}
        <rect x="160" y="110" width="80" height="80" rx="8" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.8" fill="#111111" />
        <rect x="175" y="125" width="50" height="50" rx="4" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.4" fill="#0A0A0A" />
        <circle cx="200" cy="150" r="8" fill="#ffffff" />

        {/* Bus Traces - Top */}
        <path d="M180,110 L180,60 L140,40" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.5" fill="none" />
        <circle cx="140" cy="40" r="3" fill="#ffffff" />
        <path d="M200,110 L200,45" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.8" fill="none" />
        <circle cx="200" cy="45" r="3.5" fill="#ffffff" />
        <path d="M220,110 L220,60 L260,40" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.5" fill="none" />
        <circle cx="260" cy="40" r="3" fill="#ffffff" />

        {/* Bus Traces - Bottom */}
        <path d="M180,190 L180,240 L130,260" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.5" fill="none" />
        <circle cx="130" cy="260" r="3" fill="#ffffff" />
        <path d="M200,190 L200,255" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.8" fill="none" />
        <circle cx="200" cy="255" r="3.5" fill="#ffffff" />
        <path d="M220,190 L220,240 L270,260" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.5" fill="none" />
        <circle cx="270" cy="260" r="3" fill="#ffffff" />

        {/* Bus Traces - Left */}
        <path d="M160,135 L90,135 L60,110" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.5" fill="none" />
        <circle cx="60" cy="110" r="3" fill="#ffffff" />
        <path d="M160,165 L100,165 L70,190" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.5" fill="none" />
        <circle cx="70" cy="190" r="3" fill="#ffffff" />

        {/* Bus Traces - Right */}
        <path d="M240,135 L310,135 L340,110" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.5" fill="none" />
        <circle cx="340" cy="110" r="3" fill="#ffffff" />
        <path d="M240,165 L300,165 L330,190" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.5" fill="none" />
        <circle cx="330" cy="190" r="3" fill="#ffffff" />

        {/* Perimeter Chip Pins */}
        {[170, 185, 200, 215, 230].map((x) => (
          <React.Fragment key={x}>
            <line x1={x} y1="104" x2={x} y2="110" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.7" />
            <line x1={x} y1="190" x2={x} y2="196" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.7" />
          </React.Fragment>
        ))}
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
    </div>
  );
}

/**
 * 9. Voronoi Polygonal Tessellation Pattern
 * Represents store delivery catchment zones, customer geofencing, and proximity clusters.
 */
export function VoronoiTessellationPattern({ className = '' }) {
  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0A0A0A] flex items-center justify-center select-none ${className}`}>
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full opacity-65 transition-transform duration-700 hover:scale-105"
      >
        {/* Voronoi Cell Polygons */}
        {/* Cell 1 */}
        <polygon points="50,40 160,30 180,110 90,130 30,90" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.3" fill="#ffffff" fillOpacity="0.02" />
        <circle cx="100" cy="80" r="3" fill="#ffffff" fillOpacity="0.6" />

        {/* Cell 2 - Center High Priority */}
        <polygon points="160,30 280,40 310,130 230,160 180,110" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.8" fill="#ffffff" fillOpacity="0.08" />
        <circle cx="230" cy="95" r="4.5" fill="#ffffff" />

        {/* Cell 3 */}
        <polygon points="280,40 380,60 370,160 310,130" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.25" fill="#ffffff" fillOpacity="0.02" />
        <circle cx="335" cy="95" r="3" fill="#ffffff" fillOpacity="0.6" />

        {/* Cell 4 */}
        <polygon points="90,130 180,110 230,160 170,240 70,210" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.45" fill="#ffffff" fillOpacity="0.03" />
        <circle cx="150" cy="170" r="3" fill="#ffffff" fillOpacity="0.7" />

        {/* Cell 5 */}
        <polygon points="230,160 310,130 370,160 350,250 250,260 170,240" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.35" fill="#ffffff" fillOpacity="0.04" />
        <circle cx="270" cy="200" r="3.5" fill="#ffffff" fillOpacity="0.8" />

        {/* Cell 6 */}
        <polygon points="70,210 170,240 140,285 40,270" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.2" fill="none" />
        <circle cx="105" cy="250" r="2.5" fill="#ffffff" fillOpacity="0.5" />

        {/* Perimeter Radius Arc */}
        <circle cx="230" cy="95" r="85" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.3" strokeDasharray="4 4" fill="none" />
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
    </div>
  );
}

/**
 * 10. Large Complex Moiré Geometric Canvas
 * For hero backdrop and trust showcase panels.
 */
export function MoireInterferencePattern({ className = '' }) {
  return (
    <div className={`relative w-full h-full overflow-hidden bg-black flex items-center justify-center select-none ${className}`}>
      <svg
        viewBox="0 0 600 600"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full opacity-45 transition-transform duration-1000 hover:rotate-6"
      >
        <defs>
          <radialGradient id="moireRadial" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.25" />
            <stop offset="60%" stopColor="#ffffff" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="300" cy="300" r="280" fill="url(#moireRadial)" />

        {/* Primary Concentric Set */}
        {[30, 50, 70, 90, 110, 130, 150, 170, 190, 210, 230, 250, 270].map((r, i) => (
          <circle
            key={`c1-${i}`}
            cx="300"
            cy="300"
            r={r}
            stroke="#ffffff"
            strokeWidth="0.8"
            strokeOpacity={0.15 + (i % 3) * 0.1}
            strokeDasharray={i % 2 === 0 ? "4 4" : "none"}
          />
        ))}

        {/* Offset Interference Set for Moiré Illusion */}
        {[35, 55, 75, 95, 115, 135, 155, 175, 195, 215, 235, 255].map((r, i) => (
          <ellipse
            key={`c2-${i}`}
            cx="290"
            cy="310"
            rx={r}
            ry={r * 0.88}
            stroke="#ffffff"
            strokeWidth="0.6"
            strokeOpacity="0.2"
            transform={`rotate(${i * 8} 290 310)`}
          />
        ))}

        {/* Diagonal Ray Crossings */}
        <line x1="0" y1="0" x2="600" y2="600" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.1" />
        <line x1="600" y1="0" x2="0" y2="600" stroke="#ffffff" strokeWidth="0.5" strokeOpacity="0.1" />
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent pointer-events-none" />
    </div>
  );
}

/**
 * 11. High-Tech Dot Matrix Grid Pattern
 */
export function DotMatrixGridPattern({ className = '' }) {
  return (
    <div
      className={`w-full h-full bg-[radial-gradient(#ffffff22_1.5px,transparent_1.5px)] [background-size:20px_20px] ${className}`}
    />
  );
}
