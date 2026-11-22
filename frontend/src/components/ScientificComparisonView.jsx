import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Minus,
  Maximize2,
  Layers,
  Columns,
  Eye,
  Crosshair,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Info,
  SplitSquareVertical,
  Activity,
} from 'lucide-react';
import { CLASS_DEFINITIONS, CLASS_COLORS } from '../classConfig';

export default function ScientificComparisonView({
  selectedItem,
  previewUrl,
  maskPreviewUrl,
  gtPreviewUrl,
  diffPreviewUrl,
  groundTruthAvailable,
  metadata,
  metrics,
  layers,
  opacity,
  onChangeOpacity,
  activeClassFilter,
  setActiveClassFilter,
}) {
  // Synchronized Pan & Zoom State
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Natural Dimensions
  const [imgDims, setImgDims] = useState({ width: 1250, height: 650 });

  // Comparison Modes: 'side_by_side' | 'overlay' | 'difference' | 'class_isolate'
  const [comparisonMode, setComparisonMode] = useState('side_by_side');
  // Panel Count: 3 (SAR, GT, Pred) or 2 (SAR, Pred)
  const [panelLayout, setPanelLayout] = useState('3_panel');

  // Overlay Sub-mode: 'pred_on_sar' | 'gt_on_sar' | 'both_on_sar'
  const [overlayTarget, setOverlayTarget] = useState('pred_on_sar');
  const [overlayOpacity, setOverlayOpacity] = useState(opacity || 0.65);

  // Synchronized pan/zoom across all panels
  const containerRef = useRef(null);

  // Reset viewport when a new preview image is loaded
  useEffect(() => {
    if (!previewUrl) return;
    fitToContainer();
  }, [previewUrl]);

  const fitToContainer = useCallback((w = imgDims.width, h = imgDims.height) => {
    if (!containerRef.current) return;
    const cw = containerRef.current.clientWidth / (panelLayout === '3_panel' ? 3 : 2);
    const ch = containerRef.current.clientHeight - 80;
    if (cw <= 0 || ch <= 0) return;

    const scaleX = (cw - 40) / w;
    const scaleY = (ch - 40) / h;
    const fitScale = Math.min(scaleX, scaleY, 1.2);

    setScale(Math.max(fitScale, 0.15));
    setPosition({
      x: (cw - w * fitScale) / 2,
      y: (ch - h * fitScale) / 2,
    });
  }, [imgDims, panelLayout]);

  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    setPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  const handleWheel = (e) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
    setScale((prev) => Math.min(Math.max(prev * zoomFactor, 0.1), 12));
  };

  const handleZoomIn = () => setScale((s) => Math.min(s * 1.3, 12));
  const handleZoomOut = () => setScale((s) => Math.max(s * 0.75, 0.1));
  const handleZoomReset = () => {
    setScale(1);
    setPosition({ x: 20, y: 20 });
  };

  const onImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.target;
    if (naturalWidth && naturalHeight) {
      setImgDims({ width: naturalWidth, height: naturalHeight });
      fitToContainer(naturalWidth, naturalHeight);
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#050b14] select-none overflow-hidden">
      {/* 1. Header: Selected Image Indicator & Mode Switches */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#091524] border-b border-[#1b3552] text-xs">
        {/* Selected Image Status Pill */}
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="font-mono font-bold text-slate-200">
            {selectedItem?.filename || 'No Image Selected'}
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400">Sentinel-1 (10m)</span>
          <span className="text-slate-500">•</span>
          <span className="font-mono text-slate-300">
            {imgDims.width} × {imgDims.height} px
          </span>
          <span className="text-slate-500">•</span>
          {groundTruthAvailable ? (
            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
              <CheckCircle2 className="w-3 h-3" />
              Ground Truth Annotated
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-slate-400 font-medium bg-slate-800/60 px-2 py-0.5 rounded border border-slate-700/50">
              <Info className="w-3 h-3" />
              Ground Truth Unavailable
            </span>
          )}
        </div>

        {/* Comparison Mode Selector */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[#0d1d33] p-0.5 rounded-lg border border-[#1b3552]">
            <button
              type="button"
              onClick={() => setComparisonMode('side_by_side')}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                comparisonMode === 'side_by_side'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Side-by-Side
            </button>
            <button
              type="button"
              onClick={() => setComparisonMode('overlay')}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                comparisonMode === 'overlay'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Overlay
            </button>
            <button
              type="button"
              disabled={!groundTruthAvailable}
              onClick={() => setComparisonMode('difference')}
              title={!groundTruthAvailable ? 'Requires ground truth annotation' : 'Pixel-wise difference map'}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                comparisonMode === 'difference'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : groundTruthAvailable
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 cursor-not-allowed'
              }`}
            >
              Difference Map
            </button>
            <button
              type="button"
              onClick={() => setComparisonMode('class_isolate')}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                comparisonMode === 'class_isolate'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Class Isolate
            </button>
          </div>

          {/* Panel Layout Toggle (3-Panel vs 2-Panel) */}
          {comparisonMode === 'side_by_side' && (
            <div className="flex items-center bg-[#0d1d33] p-0.5 rounded-lg border border-[#1b3552]">
              <button
                type="button"
                onClick={() => setPanelLayout('3_panel')}
                disabled={!groundTruthAvailable}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all ${
                  panelLayout === '3_panel' && groundTruthAvailable
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                3-Panel
              </button>
              <button
                type="button"
                onClick={() => setPanelLayout('2_panel')}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all ${
                  panelLayout === '2_panel'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                2-Panel (SAR + Pred)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Sub-Control Bar: Overlay & Class Isolation Controls */}
      {comparisonMode === 'overlay' && (
        <div className="flex items-center justify-between px-4 py-1.5 bg-[#081321] border-b border-[#162a42] text-xs">
          <div className="flex items-center gap-3">
            <span className="text-slate-400">Overlay Target:</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOverlayTarget('pred_on_sar')}
                className={`px-2.5 py-0.5 rounded text-[11px] ${
                  overlayTarget === 'pred_on_sar'
                    ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                MambaMPD Prediction
              </button>
              {groundTruthAvailable && (
                <button
                  type="button"
                  onClick={() => setOverlayTarget('gt_on_sar')}
                  className={`px-2.5 py-0.5 rounded text-[11px] ${
                    overlayTarget === 'gt_on_sar'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Ground Truth
                </button>
              )}
              {groundTruthAvailable && (
                <button
                  type="button"
                  onClick={() => setOverlayTarget('both_on_sar')}
                  className={`px-2.5 py-0.5 rounded text-[11px] ${
                    overlayTarget === 'both_on_sar'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Both (Dual Contours)
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Sliders className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400 text-[11px]">Opacity:</span>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(parseFloat(e.target.value))}
              className="w-28 accent-cyan-400 h-1 bg-slate-700 rounded-lg cursor-pointer"
            />
            <span className="font-mono text-cyan-300 text-[11px] w-8">
              {Math.round(overlayOpacity * 100)}%
            </span>
          </div>
        </div>
      )}

      {comparisonMode === 'class_isolate' && (
        <div className="flex items-center gap-2 px-4 py-1.5 bg-[#081321] border-b border-[#162a42] text-xs">
          <span className="text-slate-400">Filter Class:</span>
          <button
            type="button"
            onClick={() => setActiveClassFilter(null)}
            className={`px-2.5 py-0.5 rounded text-[11px] ${
              activeClassFilter === null
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All Classes (Full Mask)
          </button>
          {CLASS_DEFINITIONS.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => setActiveClassFilter(cls.id)}
              className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] border transition-all ${
                activeClassFilter === cls.id
                  ? 'border-white text-white font-bold shadow'
                  : 'border-transparent text-slate-300 hover:text-white'
              }`}
              style={{
                backgroundColor: activeClassFilter === cls.id ? `${cls.hex}40` : 'transparent',
              }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: cls.hex }}
              />
              <span>{cls.name} (Class {cls.id})</span>
            </button>
          ))}
        </div>
      )}

      {/* 3. Main Synchronized Inspection Canvas */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className="flex-1 relative overflow-hidden cursor-grab active:cursor-grabbing bg-[#050b14]"
      >
        {/* A. SIDE-BY-SIDE MODE */}
        {comparisonMode === 'side_by_side' && (
          <div className="w-full h-full flex divide-x divide-[#182a40]">
            {/* Panel 1: Original SAR Image (Never polluted with segmentation colors) */}
            <div className="flex-1 flex flex-col relative overflow-hidden bg-[#070e1a]">
              <div className="absolute top-2 left-2 z-10 bg-[#091524]/90 backdrop-blur px-2.5 py-1 rounded border border-[#1b3552] text-[11px] font-semibold text-slate-200">
                1. Original Sentinel-1 SAR
              </div>
              <div className="w-full h-full relative overflow-hidden">
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: `${imgDims.width}px`,
                    height: `${imgDims.height}px`,
                    transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                    transformOrigin: '0 0',
                  }}
                >
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Original SAR"
                      onLoad={onImageLoad}
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none select-none block"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Panel 2: Ground Truth Segmentation (Only if 3-panel mode) */}
            {panelLayout === '3_panel' && (
              <div className="flex-1 flex flex-col relative overflow-hidden bg-[#070e1a]">
                <div className="absolute top-2 left-2 z-10 bg-[#091524]/90 backdrop-blur px-2.5 py-1 rounded border border-[#1b3552] text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  2. Ground Truth (M4D Reference)
                </div>
                <div className="w-full h-full relative overflow-hidden">
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: `${imgDims.width}px`,
                      height: `${imgDims.height}px`,
                      transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                      transformOrigin: '0 0',
                    }}
                  >
                    {gtPreviewUrl ? (
                      <img
                        src={gtPreviewUrl}
                        alt="Ground Truth"
                        draggable={false}
                        className="w-full h-full object-contain pointer-events-none select-none block"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 bg-[#060e18] p-6 text-center">
                        <AlertTriangle className="w-8 h-8 text-amber-500/60 mb-2" />
                        <span className="text-xs font-semibold text-slate-300">
                          Ground Truth Unavailable
                        </span>
                        <p className="text-[11px] text-slate-500 mt-1">
                          No reference annotation exists for this scene.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Panel 3: MambaMPD Model Prediction */}
            <div className="flex-1 flex flex-col relative overflow-hidden bg-[#070e1a]">
              <div className="absolute top-2 left-2 z-10 bg-[#091524]/90 backdrop-blur px-2.5 py-1 rounded border border-[#1b3552] text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                {panelLayout === '3_panel' ? '3.' : '2.'} MambaMPD Prediction (final_model.pth)
              </div>
              <div className="w-full h-full relative overflow-hidden">
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: `${imgDims.width}px`,
                    height: `${imgDims.height}px`,
                    transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                    transformOrigin: '0 0',
                  }}
                >
                  {maskPreviewUrl ? (
                    <img
                      src={maskPreviewUrl}
                      alt="MambaMPD Prediction"
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none select-none block"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-500 bg-[#060e18]">
                      Awaiting model inference...
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* B. OVERLAY MODE */}
        {comparisonMode === 'overlay' && (
          <div className="w-full h-full flex items-center justify-center relative overflow-hidden bg-[#070e1a]">
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: `${imgDims.width}px`,
                height: `${imgDims.height}px`,
                transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                transformOrigin: '0 0',
              }}
              className="relative"
            >
              {/* Base SAR Image */}
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Base SAR"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none select-none block"
                />
              )}

              {/* Prediction Overlay */}
              {(overlayTarget === 'pred_on_sar' || overlayTarget === 'both_on_sar') && maskPreviewUrl && (
                <img
                  src={maskPreviewUrl}
                  alt="Prediction Overlay"
                  draggable={false}
                  style={{ opacity: overlayOpacity }}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                />
              )}

              {/* Ground Truth Overlay */}
              {(overlayTarget === 'gt_on_sar' || overlayTarget === 'both_on_sar') && gtPreviewUrl && (
                <img
                  src={gtPreviewUrl}
                  alt="Ground Truth Overlay"
                  draggable={false}
                  style={{
                    opacity: overlayTarget === 'both_on_sar' ? overlayOpacity * 0.7 : overlayOpacity,
                  }}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                />
              )}
            </div>
          </div>
        )}

        {/* C. DIFFERENCE MAP MODE */}
        {comparisonMode === 'difference' && (
          <div className="w-full h-full flex items-center justify-center relative overflow-hidden bg-[#070e1a]">
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: `${imgDims.width}px`,
                height: `${imgDims.height}px`,
                transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                transformOrigin: '0 0',
              }}
            >
              {diffPreviewUrl ? (
                <img
                  src={diffPreviewUrl}
                  alt="Difference Map"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none select-none block"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 bg-[#060e18] p-6 text-center">
                  <AlertTriangle className="w-8 h-8 text-amber-500/60 mb-2" />
                  <span className="text-xs font-semibold text-slate-300">
                    Difference Map Unavailable
                  </span>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Pixel-wise difference map requires both ground truth reference labels and model predictions.
                  </p>
                </div>
              )}
            </div>

            {/* Difference Map Legend */}
            {diffPreviewUrl && (
              <div className="absolute top-4 right-4 z-20 bg-[#091524]/95 backdrop-blur-md border border-[#1b3552] rounded-xl p-3 shadow-2xl text-xs space-y-2">
                <span className="font-bold text-slate-200 text-xs block border-b border-slate-700/60 pb-1.5">
                  Difference Map Legend
                </span>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-[#00F2FE]" />
                    <span className="text-slate-300 font-medium">True Positive (Oil Spill)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-[#FACC15]" />
                    <span className="text-slate-300 font-medium">False Positive (Predicted Oil, GT Clean)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-[#EC4899]" />
                    <span className="text-slate-300 font-medium">False Negative (Missed Oil Spill)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-[#1E293B] border border-slate-600" />
                    <span className="text-slate-400">Correct Non-Oil (Sea / Other)</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* D. CLASS ISOLATION MODE */}
        {comparisonMode === 'class_isolate' && (
          <div className="w-full h-full flex items-center justify-center relative overflow-hidden bg-[#070e1a]">
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: `${imgDims.width}px`,
                height: `${imgDims.height}px`,
                transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                transformOrigin: '0 0',
              }}
            >
              {maskPreviewUrl && (
                <img
                  src={maskPreviewUrl}
                  alt="Class Isolation Mask"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none select-none block"
                />
              )}
            </div>
          </div>
        )}

        {/* Floating Zoom & Pan Controls */}
        <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2 bg-[#091524]/95 backdrop-blur border border-[#1b3552] rounded-lg shadow-xl p-1">
          <button
            type="button"
            onClick={handleZoomIn}
            title="Zoom In"
            className="p-1.5 text-slate-300 hover:text-cyan-400 hover:bg-[#132840] rounded transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            title="Zoom Out"
            className="p-1.5 text-slate-300 hover:text-cyan-400 hover:bg-[#132840] rounded transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => fitToContainer()}
            title="Fit to Window"
            className="p-1.5 text-slate-300 hover:text-cyan-400 hover:bg-[#132840] rounded transition-colors"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomReset}
            title="100% Actual Pixel Size"
            className="px-2 py-1 text-[11px] font-mono font-bold text-slate-300 hover:text-cyan-400 hover:bg-[#132840] rounded transition-colors"
          >
            1:1
          </button>
          <div className="h-4 w-px bg-slate-700 mx-1" />
          <span className="font-mono text-cyan-300 text-[11px] px-1">
            {Math.round(scale * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
}
