import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Minus,
  Maximize2,
  RotateCcw,
  Eye,
  Crosshair,
  Layers as LayersIcon,
  X,
  Compass,
} from 'lucide-react';

export default function MapViewer({
  geojson,
  metadata,
  previewUrl,
  maskPreviewUrl,
  layers = {},
  opacity = 0.5,
  blendMode = 'Normal',
}) {
  const containerRef = useRef(null);
  const imageRef = useRef(null);

  // Pan and Zoom Transform State
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Natural Image Dimensions
  const [imgDims, setImgDims] = useState({ width: 512, height: 512 });
  const [imageLoaded, setImageLoaded] = useState(false);

  // Mouse Pixel Coordinates on Image
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0, inside: false });

  // Selected / Hovered Spill Feature for Popup Card
  const [activeFeature, setActiveFeature] = useState(null);
  const [showMinimap, setShowMinimap] = useState(true);

  // Reset zoom & pan when a new previewUrl loads
  useEffect(() => {
    if (!previewUrl) return;
    setImageLoaded(false);
    setActiveFeature(null);
  }, [previewUrl]);

  // Fit image to container view once loaded
  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.target;
    setImgDims({ width: naturalWidth, height: naturalHeight });
    setImageLoaded(true);
    fitToContainer(naturalWidth, naturalHeight);

    // Auto-select first spill if present
    if (geojson?.features && geojson.features.length > 0) {
      setActiveFeature(geojson.features[0]);
    }
  };

  const fitToContainer = useCallback((w = imgDims.width, h = imgDims.height) => {
    if (!containerRef.current) return;
    const cw = containerRef.current.clientWidth;
    const ch = containerRef.current.clientHeight;
    if (cw === 0 || ch === 0) return;

    // Leave a comfortable 40px margin
    const scaleX = (cw - 80) / w;
    const scaleY = (ch - 80) / h;
    const fitScale = Math.min(scaleX, scaleY, 1.5);

    setScale(Math.max(fitScale, 0.1));
    setPosition({
      x: (cw - w * fitScale) / 2,
      y: (ch - h * fitScale) / 2,
    });
  }, [imgDims]);

  // Pan handlers
  const handleMouseDown = (e) => {
    if (e.button !== 0) return; // Only left click pans
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }

    // Compute pixel coordinates relative to original image
    if (containerRef.current && imageLoaded) {
      const rect = containerRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const imgX = (mouseX - position.x) / scale;
      const imgY = (mouseY - position.y) / scale;

      if (imgX >= 0 && imgX <= imgDims.width && imgY >= 0 && imgY <= imgDims.height) {
        setCursorPos({
          x: Math.round(imgX),
          y: Math.round(imgY),
          inside: true,
        });
      } else {
        setCursorPos((prev) => ({ ...prev, inside: false }));
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Zoom with scroll wheel centered on cursor
  const handleWheel = (e) => {
    e.preventDefault();
    if (!containerRef.current) return;

    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
    const rect = containerRef.current.getBoundingClientRect();
    const cursorX = e.clientX - rect.left;
    const cursorY = e.clientY - rect.top;

    setScale((prevScale) => {
      const nextScale = Math.min(Math.max(prevScale * zoomFactor, 0.15), 15);
      // Adjust position so the point under cursor stays fixed
      setPosition((prevPos) => ({
        x: cursorX - ((cursorX - prevPos.x) / prevScale) * nextScale,
        y: cursorY - ((cursorY - prevPos.y) / prevScale) * nextScale,
      }));
      return nextScale;
    });
  };

  const zoomIn = () => {
    if (!containerRef.current) return;
    const cw = containerRef.current.clientWidth / 2;
    const ch = containerRef.current.clientHeight / 2;
    setScale((prev) => {
      const next = Math.min(prev * 1.3, 15);
      setPosition((p) => ({
        x: cw - ((cw - p.x) / prev) * next,
        y: ch - ((ch - p.y) / prev) * next,
      }));
      return next;
    });
  };

  const zoomOut = () => {
    if (!containerRef.current) return;
    const cw = containerRef.current.clientWidth / 2;
    const ch = containerRef.current.clientHeight / 2;
    setScale((prev) => {
      const next = Math.max(prev * 0.75, 0.15);
      setPosition((p) => ({
        x: cw - ((cw - p.x) / prev) * next,
        y: ch - ((ch - p.y) / prev) * next,
      }));
      return next;
    });
  };

  const zoomActual = () => {
    if (!containerRef.current) return;
    const cw = containerRef.current.clientWidth;
    const ch = containerRef.current.clientHeight;
    setScale(1);
    setPosition({
      x: (cw - imgDims.width) / 2,
      y: (ch - imgDims.height) / 2,
    });
  };

  // Extract polygon SVG path or points from GeoJSON feature
  const getPolygonPoints = (feature) => {
    // 1. Check pixel_polygon property
    const pixelPoly = feature?.properties?.pixel_polygon;
    if (pixelPoly && Array.isArray(pixelPoly) && pixelPoly.length > 0) {
      return pixelPoly.map((pt) => `${pt[0]},${pt[1]}`).join(' ');
    }

    // 2. Check geometry.coordinates
    const coords = feature?.geometry?.coordinates;
    if (coords && Array.isArray(coords)) {
      const ring = Array.isArray(coords[0]) ? coords[0] : coords;
      // If coordinates look like pixel coordinates (< imgDims)
      if (ring.length > 0 && typeof ring[0][0] === 'number') {
        const isPixel = ring[0][0] > 0 && ring[0][0] <= imgDims.width;
        if (isPixel) {
          return ring.map((pt) => `${pt[0]},${pt[1]}`).join(' ');
        }
      }
    }
    return null;
  };

  // Convert blend mode string to CSS
  const getCssBlendMode = (mode) => {
    switch (mode?.toLowerCase()) {
      case 'screen':
        return 'screen';
      case 'multiply':
        return 'multiply';
      case 'overlay':
        return 'overlay';
      case 'color dodge':
        return 'color-dodge';
      case 'soft light':
        return 'soft-light';
      default:
        return 'normal';
    }
  };

  // Resolution calculation
  const resMeters = metadata?.resolution_m || 10.0;
  const scaleBarPixels = 100 * scale; // pixels on screen for 100 meters
  const scaleBarLabel = `${Math.round((100 * resMeters) / 10)} m`;

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      className="relative w-full h-full bg-[#050b14] overflow-hidden select-none cursor-grab active:cursor-grabbing"
      style={{
        backgroundImage: `
          radial-gradient(circle at 50% 50%, #0d1e33 0%, #050b14 75%),
          linear-gradient(to right, rgba(27, 45, 68, 0.25) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(27, 45, 68, 0.25) 1px, transparent 1px)
        `,
        backgroundSize: '100% 100%, 40px 40px, 40px 40px',
      }}
    >
      {/* Tactical Center Crosshair Marks in Background */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-15">
        <div className="w-48 h-48 border border-cyan-500 rounded-full flex items-center justify-center">
          <div className="w-24 h-24 border border-cyan-500/60 rounded-full" />
        </div>
      </div>

      {/* Main SAR Image & Mask Interactive Plane */}
      {previewUrl ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: `${imgDims.width}px`,
            height: `${imgDims.height}px`,
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transformOrigin: '0 0',
            boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(0, 242, 254, 0.25)',
            transition: isDragging ? 'none' : 'box-shadow 0.2s',
          }}
          className="relative bg-black"
        >
          {/* Layer 1: SAR Base Raster */}
          {layers.sarImagery !== false && (
            <img
              ref={imageRef}
              src={previewUrl}
              alt="SAR Imagery"
              onLoad={handleImageLoad}
              draggable={false}
              className="w-full h-full object-contain pointer-events-none select-none block"
              style={{
                imageRendering: scale > 2 ? 'pixelated' : 'auto',
              }}
            />
          )}

          {/* Layer 2: 5-Class Prediction Mask */}
          {maskPreviewUrl && layers.oilPrediction !== false && (
            <img
              src={maskPreviewUrl}
              alt="MambaMPD 5-Class Segmentation Mask"
              draggable={false}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
              style={{
                opacity: Math.max(0.05, opacity),
                mixBlendMode: getCssBlendMode(blendMode),
                imageRendering: scale > 2 ? 'pixelated' : 'auto',
              }}
            />
          )}

          {/* Layer 3: Vector Polygons (SVG Overlay) */}
          {geojson?.features && layers.oilPolygon !== false && (
            <svg
              viewBox={`0 0 ${imgDims.width} ${imgDims.height}`}
              className="absolute inset-0 w-full h-full pointer-events-auto"
              style={{ overflow: 'visible' }}
            >
              {geojson.features.map((feat, idx) => {
                const pts = getPolygonPoints(feat);
                if (!pts) return null;
                const isSelected = activeFeature?.id === feat.id || activeFeature?.properties?.spill_id === feat.properties?.spill_id;

                return (
                  <g key={feat.id || idx}>
                    {/* Golden-Yellow Glowing Contour + Red Slick Fill */}
                    <polygon
                      points={pts}
                      fill="rgba(220, 38, 38, 0.45)"
                      stroke={isSelected ? '#38bdf8' : '#eab308'}
                      strokeWidth={isSelected ? '3.5' : '2.4'}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      className="cursor-pointer transition-colors duration-150 hover:fill-red-600/60"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveFeature(feat);
                      }}
                    />
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      ) : (
        /* Empty State */
        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 gap-4 pointer-events-none">
          <div className="w-20 h-20 rounded-full border-2 border-dashed border-cyan-500/40 flex items-center justify-center animate-spin-slow">
            <Crosshair className="w-10 h-10 text-cyan-400/60" />
          </div>
          <div className="text-center max-w-sm">
            <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider mb-1">
              SAR Surveillance Canvas Ready
            </h3>
            <p className="text-xs text-slate-400">
              Select an image from Project Items or upload a new SAR frame to inspect detections.
            </p>
          </div>
        </div>
      )}

      {/* Floating Detection Telemetry Card (Active Spill) */}
      {activeFeature && (
        <div className="absolute top-16 right-5 z-20 bg-[#091524]/95 backdrop-blur-md border border-[#1d3856] rounded-xl p-3.5 shadow-2xl text-slate-100 min-w-[240px] text-xs font-sans animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-700/60">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              <span className="font-bold text-slate-100 text-xs tracking-wide">
                Oil Spill Detection #{activeFeature.properties?.spill_id || 1}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveFeature(null)}
              className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800/60 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">Total Slick Area</span>
              <span className="font-mono font-bold text-amber-400">
                {activeFeature.properties?.area_km2 || metadata?.total_area_km2 || '0.00'} km²
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Sheen Area</span>
              <span className="font-mono text-slate-200">
                {metadata?.sheen_area_km2 || (Number(activeFeature.properties?.area_km2 || 0) * 0.95).toFixed(2)} km²
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Thick Emulsion</span>
              <span className="font-mono text-slate-200">
                {metadata?.thick_area_km2 || (Number(activeFeature.properties?.area_km2 || 0) * 0.05).toFixed(2)} km²
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Confidence</span>
              <span className="font-mono font-semibold text-emerald-400">
                {Math.round((activeFeature.properties?.mean_confidence || 0.94) * 100)}%
              </span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-700/40">
              <span className="text-slate-400">Class</span>
              <span className="font-semibold text-red-400">Class 1: Oil Spill</span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom-Left Tactical Navigation Controls */}
      <div className="absolute bottom-5 left-5 z-20 flex flex-col gap-2">
        {/* Zoom In / Out / Reset Buttons */}
        <div className="flex flex-col bg-[#091524]/95 backdrop-blur-md border border-[#1b3552] rounded-lg shadow-2xl overflow-hidden">
          <button
            type="button"
            onClick={zoomIn}
            title="Zoom In"
            className="p-2 text-slate-300 hover:text-cyan-400 hover:bg-[#132840] border-b border-[#1b3552] transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={zoomOut}
            title="Zoom Out"
            className="p-2 text-slate-300 hover:text-cyan-400 hover:bg-[#132840] border-b border-[#1b3552] transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => fitToContainer()}
            title="Fit to Window"
            className="p-2 text-slate-300 hover:text-cyan-400 hover:bg-[#132840] border-b border-[#1b3552] transition-colors"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={zoomActual}
            title="100% Actual Pixel Size"
            className="p-2 text-[10px] font-mono font-bold text-slate-300 hover:text-cyan-400 hover:bg-[#132840] transition-colors text-center"
          >
            1:1
          </button>
        </div>

        {/* Dynamic Telemetry Badges (Pixel Coordinates & Zoom Level) */}
        <div className="flex items-center gap-2">
          {cursorPos.inside && (
            <div className="bg-[#091524]/95 backdrop-blur border border-[#1b3552] px-2.5 py-1 rounded-md text-[11px] font-mono text-cyan-300 shadow-md">
              X: {cursorPos.x} px &nbsp;|&nbsp; Y: {cursorPos.y} px
            </div>
          )}

          <div className="bg-[#091524]/95 backdrop-blur border border-[#1b3552] px-2 py-1 rounded-md text-[10px] font-mono text-slate-300 shadow-md">
            {Math.round(scale * 100)}%
          </div>

          <div className="bg-[#091524]/95 backdrop-blur border border-[#1b3552] px-2.5 py-1 rounded-md text-[10px] font-mono text-slate-300 flex items-center gap-1.5 shadow-md">
            <span>{scaleBarLabel}</span>
            <span
              style={{ width: `${Math.min(Math.max(scaleBarPixels, 16), 64)}px` }}
              className="h-1 border-b-2 border-l-2 border-r-2 border-cyan-400 inline-block transition-all"
            />
          </div>
        </div>
      </div>

      {/* Floating Bottom-Right SAR Minimap / Navigator */}
      {previewUrl && showMinimap && (
        <div className="absolute bottom-5 right-5 z-20 w-48 h-36 bg-[#091524]/95 backdrop-blur-md border border-[#1b3552] rounded-lg shadow-2xl overflow-hidden flex flex-col animate-in fade-in">
          <div className="flex items-center justify-between px-2.5 py-1 bg-[#0c1c2e] border-b border-[#1b3552] text-[10px] font-semibold text-slate-300">
            <span className="flex items-center gap-1">
              <Compass className="w-3 h-3 text-cyan-400" />
              SAR Navigator
            </span>
            <button
              type="button"
              onClick={() => setShowMinimap(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden p-1">
            <img
              src={previewUrl}
              alt="Minimap thumbnail"
              className="max-w-full max-h-full object-contain opacity-70 pointer-events-none"
            />
            {/* Viewport Box */}
            <div
              className="absolute border border-cyan-400 bg-cyan-400/20 pointer-events-none transition-all"
              style={{
                width: `${Math.min(100, Math.max(10, (1 / scale) * 100))}%`,
                height: `${Math.min(100, Math.max(10, (1 / scale) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {!showMinimap && previewUrl && (
        <button
          type="button"
          onClick={() => setShowMinimap(true)}
          title="Show SAR Navigator"
          className="absolute bottom-5 right-5 z-20 p-2 bg-[#091524]/95 backdrop-blur border border-[#1b3552] rounded-lg text-slate-300 hover:text-cyan-400 shadow-xl transition-colors"
        >
          <Compass className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
