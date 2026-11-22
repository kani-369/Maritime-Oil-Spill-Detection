import React, { useState } from 'react';
import {
  ChevronsRight,
  Eye,
  EyeOff,
  Sliders,
  FileDown,
  ChevronDown,
  Layers as LayersIcon,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Download,
} from 'lucide-react';
import { CLASS_DEFINITIONS } from '../classConfig';

export default function LayersPanel({
  layers = {},
  onToggleLayer,
  opacity = 0.5,
  onChangeOpacity,
  blendMode = 'Normal',
  onChangeBlendMode,
  metadata,
  metrics,
  groundTruthAvailable,
  onExportArtifact,
  isCollapsed,
  onToggleCollapse,
}) {
  const [detectionOpen, setDetectionOpen] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);

  if (isCollapsed) {
    return (
      <div className="w-12 bg-[#09131f] border-l border-[#182a40] flex flex-col items-center py-3 gap-3 shrink-0 z-20">
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expand Layers Panel"
          className="p-2 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-[#132338] transition-colors"
        >
          <ChevronsRight className="w-4 h-4 rotate-180" />
        </button>
        <button
          type="button"
          title="Layers & Telemetry"
          className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30"
        >
          <LayersIcon className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const imageId = metadata?.image_id;

  return (
    <aside className="w-80 bg-[#09131f] border-l border-[#182a40] flex flex-col shrink-0 z-20 select-none overflow-hidden">
      {/* Header */}
      <div className="h-11 px-3.5 border-b border-[#182a40] flex items-center justify-between bg-[#0a1523]">
        <div className="flex items-center gap-2">
          <LayersIcon className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-slate-200 tracking-wider">Layer Management</span>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Collapse Panel"
          className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-[#132338]"
        >
          <ChevronsRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col divide-y divide-[#182a40]">
        {/* SECTION 1: THREE-PART LAYER MANAGEMENT SYSTEM */}
        <div className="p-3.5 space-y-4 bg-[#09131f]">
          {/* Opacity & Blend Mode Controls */}
          <div className="space-y-2 pb-3 border-b border-[#142336]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Blend Mode</span>
              <select
                value={blendMode}
                onChange={(e) => onChangeBlendMode?.(e.target.value)}
                className="bg-[#0c1a2b] border border-[#1b3552] text-slate-200 rounded px-2 py-0.5 text-xs font-mono focus:outline-none focus:border-cyan-400"
              >
                <option value="Normal">Normal</option>
                <option value="Screen">Screen</option>
                <option value="Multiply">Multiply</option>
                <option value="Overlay">Overlay</option>
                <option value="Color Dodge">Color Dodge</option>
              </select>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Prediction Opacity</span>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={opacity}
                  onChange={(e) => onChangeOpacity?.(parseFloat(e.target.value))}
                  className="w-24 accent-cyan-400 h-1 bg-slate-700 rounded cursor-pointer"
                />
                <span className="font-mono text-cyan-300 text-[11px] w-8 text-right">
                  {Math.round(opacity * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* 1.1 IMAGERY SECTION */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              1. Imagery
            </span>
            <label className="flex items-center justify-between p-2 rounded-lg bg-[#0c1a2b] hover:bg-[#0f2136] cursor-pointer transition-colors border border-transparent hover:border-[#1b3552]">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={layers.sarImagery !== false}
                  onChange={(e) => onToggleLayer('sarImagery', e.target.checked)}
                  className="rounded bg-slate-800 border-slate-600 text-cyan-400 focus:ring-0 focus:ring-offset-0"
                />
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <span className="text-xs text-slate-200 font-medium">Original SAR Image</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500">Sentinel-1</span>
            </label>
          </div>

          {/* 1.2 MODEL OUTPUT SECTION */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              2. Model Output
            </span>
            <label className="flex items-center justify-between p-2 rounded-lg bg-[#0c1a2b] hover:bg-[#0f2136] cursor-pointer transition-colors border border-transparent hover:border-[#1b3552]">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={layers.oilPrediction !== false}
                  onChange={(e) => onToggleLayer('oilPrediction', e.target.checked)}
                  className="rounded bg-slate-800 border-slate-600 text-cyan-400 focus:ring-0 focus:ring-offset-0"
                />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF3B30]" />
                <span className="text-xs text-slate-200 font-medium">Segmentation Prediction</span>
              </div>
              <span className="text-[10px] font-mono text-cyan-400">5-Class</span>
            </label>

            <label className="flex items-center justify-between p-2 rounded-lg bg-[#0c1a2b] hover:bg-[#0f2136] cursor-pointer transition-colors border border-transparent hover:border-[#1b3552]">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={layers.oilPolygon !== false}
                  onChange={(e) => onToggleLayer('oilPolygon', e.target.checked)}
                  className="rounded bg-slate-800 border-slate-600 text-cyan-400 focus:ring-0 focus:ring-offset-0"
                />
                <span className="w-2.5 h-2.5 rounded-full bg-[#eab308]" />
                <span className="text-xs text-slate-200 font-medium">Oil Spill Boundary</span>
              </div>
              <span className="text-[10px] font-mono text-amber-400">Vector</span>
            </label>
          </div>

          {/* 1.3 SEMANTIC CLASSES SECTION */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              3. Semantic Classes (Centralized Palette)
            </span>
            {CLASS_DEFINITIONS.map((c) => {
              const active = layers[c.key] !== false;
              return (
                <label
                  key={c.id}
                  className="flex items-center justify-between p-1.5 px-2 rounded-lg bg-[#0c1a2b] hover:bg-[#0f2136] cursor-pointer transition-colors border border-transparent hover:border-[#1b3552]"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(e) => onToggleLayer(c.key, e.target.checked)}
                      className="rounded bg-slate-800 border-slate-600 text-cyan-400 focus:ring-0 focus:ring-offset-0"
                    />
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                    <span className="text-xs text-slate-200">{c.name}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Class {c.id}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* SECTION 2: DETECTION INFORMATION & TELEMETRY */}
        <div className="p-3.5 space-y-3 bg-[#09131f]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              Detection Telemetry
            </span>
            {groundTruthAvailable && (
              <span className="text-[10px] font-semibold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                GT Paired
              </span>
            )}
          </div>

          <div className="bg-[#0c1a2b] border border-[#182a40] rounded-xl p-3 space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[11px]">Detection ID</span>
              <span className="font-mono text-slate-200 text-[11px] font-semibold">{metadata?.detection_id || '—'}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[11px]">Filename</span>
              <span className="font-mono text-slate-300 text-[11px] truncate max-w-[150px]" title={metadata?.filename}>
                {metadata?.filename || '—'}
              </span>
            </div>

            <div className="flex justify-between items-center pt-1 border-t border-[#182a40]">
              <span className="text-slate-400 text-[11px] font-semibold">Predicted Spill Area</span>
              <span className="font-mono font-bold text-red-400 text-xs">
                {metadata?.total_area_km2 !== undefined ? `${Number(metadata.total_area_km2).toFixed(4)} km²` : '0.0000 km²'}
              </span>
            </div>

            {groundTruthAvailable && metrics?.oil_spill_evaluation && (
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-[11px] font-semibold">Ground-Truth Area</span>
                <span className="font-mono font-bold text-emerald-400 text-xs">
                  {metrics.oil_spill_evaluation.gt_area_km2.toFixed(4)} km²
                </span>
              </div>
            )}

            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[11px]">Model Confidence</span>
              <span className="font-mono font-bold text-cyan-300 text-[11px]">
                {metadata?.model_confidence !== undefined ? `${Math.round(metadata.model_confidence * 100)}%` : '—'}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[11px]">Perimeter</span>
              <span className="font-mono text-slate-300 text-[11px]">{metadata?.perimeter_km || '0.00'} km</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[11px]">Centroid</span>
              <span className="font-mono text-slate-300 text-[11px]">{metadata?.centroid_lat_lon || '—'}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[11px]">Inference Latency</span>
              <span className="font-mono text-amber-300 text-[11px] font-semibold">
                {metadata?.latency_ms ? `${metadata.latency_ms} ms` : '—'}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[11px]">Compute Device</span>
              <span className="font-mono text-slate-300 text-[10px]">{metadata?.device || 'CPU'}</span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-400 text-[11px]">Checkpoint</span>
              <span className="font-mono text-slate-300 text-[10px] truncate max-w-[140px]" title={metadata?.checkpoint_loaded}>
                {metadata?.checkpoint_loaded || 'final_model.pth'}
              </span>
            </div>

            {metadata?.content_sha256 && (
              <div className="flex justify-between items-center pt-1 border-t border-[#182a40]">
                <span className="text-slate-400 text-[10px]">Content SHA-256</span>
                <span className="font-mono text-slate-500 text-[10px] truncate max-w-[130px]" title={metadata.content_sha256}>
                  {metadata.content_sha256.slice(0, 12)}...
                </span>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 3: SCIENTIFIC EXPORT ACTIONS (Part 9) */}
        <div className="p-3.5 space-y-2 bg-[#09131f]">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider block mb-2">
            Scientific Exports
          </span>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              disabled={!imageId}
              onClick={() => onExportArtifact?.('geojson')}
              className="flex items-center gap-1.5 p-2 rounded-lg bg-[#0c1a2b] hover:bg-[#142942] text-slate-200 border border-[#182a40] transition-colors"
            >
              <FileDown className="w-3.5 h-3.5 text-cyan-400" />
              <span>GeoJSON</span>
            </button>

            <button
              type="button"
              disabled={!imageId}
              onClick={() => onExportArtifact?.('mask_raw')}
              className="flex items-center gap-1.5 p-2 rounded-lg bg-[#0c1a2b] hover:bg-[#142942] text-slate-200 border border-[#182a40] transition-colors"
              title="Raw 1-channel class-index mask (values 0-4 preserved)"
            >
              <FileDown className="w-3.5 h-3.5 text-amber-400" />
              <span>Raw 1D Mask</span>
            </button>

            <button
              type="button"
              disabled={!imageId}
              onClick={() => onExportArtifact?.('mask_rgb')}
              className="flex items-center gap-1.5 p-2 rounded-lg bg-[#0c1a2b] hover:bg-[#142942] text-slate-200 border border-[#182a40] transition-colors"
            >
              <FileDown className="w-3.5 h-3.5 text-red-400" />
              <span>RGB Mask</span>
            </button>

            <button
              type="button"
              disabled={!imageId || !groundTruthAvailable}
              onClick={() => onExportArtifact?.('gt_rgb')}
              className={`flex items-center gap-1.5 p-2 rounded-lg border transition-colors ${
                groundTruthAvailable
                  ? 'bg-[#0c1a2b] hover:bg-[#142942] text-slate-200 border-[#182a40]'
                  : 'bg-[#08111c] text-slate-600 border-transparent cursor-not-allowed'
              }`}
            >
              <FileDown className="w-3.5 h-3.5 text-emerald-400" />
              <span>GT Mask</span>
            </button>

            <button
              type="button"
              disabled={!imageId || !groundTruthAvailable}
              onClick={() => onExportArtifact?.('metrics_json')}
              className={`flex items-center gap-1.5 p-2 rounded-lg border transition-colors ${
                groundTruthAvailable
                  ? 'bg-[#0c1a2b] hover:bg-[#142942] text-slate-200 border-[#182a40]'
                  : 'bg-[#08111c] text-slate-600 border-transparent cursor-not-allowed'
              }`}
            >
              <FileDown className="w-3.5 h-3.5 text-indigo-400" />
              <span>Metrics JSON</span>
            </button>

            <button
              type="button"
              disabled={!imageId}
              onClick={() => onExportArtifact?.('stats_json')}
              className="flex items-center gap-1.5 p-2 rounded-lg bg-[#0c1a2b] hover:bg-[#142942] text-slate-200 border border-[#182a40] transition-colors"
            >
              <FileDown className="w-3.5 h-3.5 text-slate-400" />
              <span>Stats JSON</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
