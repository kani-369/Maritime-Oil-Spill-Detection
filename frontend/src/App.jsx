import React, { useState, useEffect, useRef } from 'react';
import {
  Zap,
  Loader2,
  AlertTriangle,
  Download,
  FileDown,
  Layers,
  Activity,
  SplitSquareVertical,
  Map as MapIcon,
} from 'lucide-react';
import Navbar from './components/Navbar';
import ProjectItemsPanel from './components/ProjectItemsPanel';
import MapViewer from './components/MapViewer';
import LayersPanel from './components/LayersPanel';
import ScientificComparisonView from './components/ScientificComparisonView';
import ScientificAnalysisDashboard from './components/ScientificAnalysisDashboard';
import { CLASS_DEFINITIONS } from './classConfig';

export default function App() {
  // Navigation: 'Evaluation' | 'Map' | 'Analysis' | 'Exports'
  const [activeTab, setActiveTab] = useState('Evaluation');

  // Project Items & Selection
  const [projectItems, setProjectItems] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [health, setHealth] = useState(null);
  const [datasetDir, setDatasetDir] = useState(null);
  const [isInferring, setIsInferring] = useState(false);

  // In-Memory Immutable Cache: itemId -> { metadata, geojson, previewUrl, maskPreviewUrl, gtPreviewUrl, diffPreviewUrl, metrics, groundTruthAvailable }
  const itemCacheRef = useRef({});
  // Async Race Condition Guard
  const activeRequestIdRef = useRef(0);

  // Active Display State (Bound strictly to selectedItemId)
  const [metadata, setMetadata] = useState(null);
  const [geojson, setGeojson] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [maskPreviewUrl, setMaskPreviewUrl] = useState('');
  const [gtPreviewUrl, setGtPreviewUrl] = useState(null);
  const [diffPreviewUrl, setDiffPreviewUrl] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [groundTruthAvailable, setGroundTruthAvailable] = useState(false);

  // Class Isolation Filter (null = show all)
  const [activeClassFilter, setActiveClassFilter] = useState(null);

  // Panel Collapsing State
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);

  // Layer State
  const [layers, setLayers] = useState({
    oilPrediction: true,
    oilPolygon: true,
    sarImagery: true,
    seaSurface: true,
    lookAlike: true,
    ship: true,
    land: true,
  });
  const [opacity, setOpacity] = useState(0.65);
  const [blendMode, setBlendMode] = useState('Normal');

  // Load Dataset & Health on Mount
  useEffect(() => {
    // 1. Fetch Health Status
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => setHealth(data))
      .catch((err) => console.warn('Health check unreachable:', err));

    // 2. Fetch Real Dataset Images from Local Workspace
    fetch('/api/samples')
      .then((r) => r.json())
      .then((data) => {
        if (data.samples && data.samples.length > 0) {
          setProjectItems(data.samples);
          setDatasetDir(data.dataset_dir);
          // Auto-select first real test image
          handleSelectItem(data.samples[0]);
        }
      })
      .catch((err) => console.warn('Dataset samples unreachable:', err));
  }, []);

  const handleToggleLayer = (layerId, isChecked) => {
    setLayers((prev) => ({ ...prev, [layerId]: isChecked }));
  };

  const selectedItem = projectItems.find((it) => it.id === selectedItemId) || projectItems[0];

  // 1. State-Safe Item Selection (Part 1 & Part 8 Requirement)
  const handleSelectItem = (item) => {
    if (!item) return;
    setSelectedItemId(item.id);

    // Set preview URL to the authentic raster
    setPreviewUrl(item.previewUrl || null);

    // Check if we have cached results for THIS specific item
    const cached = itemCacheRef.current[item.id];
    if (cached) {
      setMetadata(cached.metadata);
      setGeojson(cached.geojson);
      setMaskPreviewUrl(cached.maskPreviewUrl || '');
      setGtPreviewUrl(cached.gtPreviewUrl || null);
      setDiffPreviewUrl(cached.diffPreviewUrl || null);
      setMetrics(cached.metrics || null);
      setGroundTruthAvailable(cached.groundTruthAvailable || false);
    } else {
      // RESET ALL PREDICTION AND GT STATE TO PREVENT PREVIOUS IMAGE'S MASKS FROM BLEEDING IN
      setGeojson(null);
      setMaskPreviewUrl('');
      setGtPreviewUrl(null);
      setDiffPreviewUrl(null);
      setMetrics(null);
      setGroundTruthAvailable(Boolean(item.has_ground_truth));
      setMetadata({
        image_id: item.id,
        filename: item.filename,
        detection_id: `OIL-${item.id}`,
        width: 1250,
        height: 650,
        crs: 'EPSG:4326',
        has_georeference: false,
        total_oil_spills: 0,
        total_area_km2: 0.0,
        acquisition_date: item.date,
        satellite: item.satellite,
        resolution: item.resolution,
        ground_truth_available: Boolean(item.has_ground_truth),
      });
    }
  };

  // 2. Race-Condition-Proof Inference Execution (Part 1 & Part 8 Requirement)
  const handleRunInference = async (targetItem, forceRecompute = false) => {
    const item = targetItem || selectedItem;
    if (!item) return;

    // Increment request ID to invalidate any prior in-flight inference responses
    const currentReqId = ++activeRequestIdRef.current;
    const targetItemId = item.id;

    setIsInferring(true);

    try {
      const formData = new FormData();
      if (item.file_path) {
        formData.append('file_path', item.file_path);
      }
      formData.append('oil_threshold', '0.5');
      formData.append('min_pixel_area', '5');
      if (forceRecompute) {
        formData.append('force_recompute', 'true');
      }

      const response = await fetch('/api/detect', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.detail || `HTTP ${response.status}`);
      }

      const data = await response.json();

      // Bundle results into immutable item cache
      const cachePackage = {
        metadata: data.metadata,
        geojson: data.geojson,
        previewUrl: data.preview_url,
        maskPreviewUrl: data.mask_preview_url,
        maskRawUrl: data.mask_raw_url,
        gtPreviewUrl: data.gt_preview_url,
        gtRawUrl: data.gt_raw_url,
        diffPreviewUrl: data.diff_preview_url,
        metrics: data.metrics,
        groundTruthAvailable: data.ground_truth_available,
      };

      // Always save to cache for target item
      itemCacheRef.current[targetItemId] = cachePackage;

      // Update projectItems list
      setProjectItems((prev) =>
        prev.map((it) =>
          it.id === targetItemId
            ? {
                ...it,
                status: 'processed',
                previewUrl: data.preview_url,
                has_ground_truth: data.ground_truth_available,
              }
            : it
        )
      );

      // ONLY update visible view if user is STILL viewing THIS item (Prevents race-condition overwriting!)
      if (currentReqId === activeRequestIdRef.current && selectedItemId === targetItemId) {
        setMetadata(data.metadata);
        setGeojson(data.geojson);
        setPreviewUrl(data.preview_url);
        setMaskPreviewUrl(data.mask_preview_url);
        setGtPreviewUrl(data.gt_preview_url);
        setDiffPreviewUrl(data.diff_preview_url);
        setMetrics(data.metrics);
        setGroundTruthAvailable(data.ground_truth_available);
      }
    } catch (err) {
      alert(`Inference failed: ${err.message}`);
      console.error('Detection error:', err);
    } finally {
      if (currentReqId === activeRequestIdRef.current) {
        setIsInferring(false);
      }
    }
  };

  // 3. Robust Upload Handler with Immediate Caching (Fixes Part 1 upload bug)
  const handleUploadImage = async (file) => {
    const tempId = `upload-${Date.now()}`;
    const newItem = {
      id: tempId,
      filename: file.name,
      date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }),
      satellite: 'Sentinel-1 SAR',
      resolution: '10 m',
      dimensions: 'Custom Upload',
      status: 'inferring',
      has_ground_truth: false,
      thumbnailUrl: URL.createObjectURL(file),
      previewUrl: URL.createObjectURL(file),
    };

    // Prepend to items list and select it immediately
    setProjectItems((prev) => [newItem, ...prev]);
    setSelectedItemId(tempId);
    setPreviewUrl(newItem.previewUrl);

    // Reset old overlays immediately
    setGeojson(null);
    setMaskPreviewUrl('');
    setGtPreviewUrl(null);
    setDiffPreviewUrl(null);
    setMetrics(null);
    setGroundTruthAvailable(false);
    setIsInferring(true);

    const currentReqId = ++activeRequestIdRef.current;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('oil_threshold', '0.5');

    try {
      const response = await fetch('/api/detect', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.detail || `HTTP ${response.status}`);
      }

      const data = await response.json();

      const cachePackage = {
        metadata: data.metadata,
        geojson: data.geojson,
        previewUrl: data.preview_url,
        maskPreviewUrl: data.mask_preview_url,
        maskRawUrl: data.mask_raw_url,
        gtPreviewUrl: data.gt_preview_url,
        gtRawUrl: data.gt_raw_url,
        diffPreviewUrl: data.diff_preview_url,
        metrics: data.metrics,
        groundTruthAvailable: data.ground_truth_available,
      };

      itemCacheRef.current[tempId] = cachePackage;

      setProjectItems((prev) =>
        prev.map((it) =>
          it.id === tempId
            ? {
                ...it,
                status: 'processed',
                previewUrl: data.preview_url,
                thumbnailUrl: data.preview_url,
                has_ground_truth: data.ground_truth_available,
              }
            : it
        )
      );

      if (currentReqId === activeRequestIdRef.current && selectedItemId === tempId) {
        setMetadata(data.metadata);
        setGeojson(data.geojson);
        setPreviewUrl(data.preview_url);
        setMaskPreviewUrl(data.mask_preview_url);
        setGtPreviewUrl(data.gt_preview_url);
        setDiffPreviewUrl(data.diff_preview_url);
        setMetrics(data.metrics);
        setGroundTruthAvailable(data.ground_truth_available);
      }
    } catch (err) {
      alert(`Upload inference error: ${err.message}`);
      console.error('Upload detection error:', err);
    } finally {
      if (currentReqId === activeRequestIdRef.current) {
        setIsInferring(false);
      }
    }
  };

  // 4. Unified Scientific Artifact Export Handler (Part 9 Requirement)
  const handleExportArtifact = (exportType) => {
    const imgId = metadata?.image_id;
    if (!imgId) {
      alert('Please run inference on an image before exporting.');
      return;
    }
    const exportUrl = `/api/export/${imgId}/${exportType}`;
    window.open(exportUrl, '_blank');
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#050b14] text-slate-100 overflow-hidden font-sans">
      {/* 1. Top Navbar */}
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} health={health} />

      {/* 2. Main Workspace Layout */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar: Real Project Items */}
        <ProjectItemsPanel
          items={projectItems}
          selectedItemId={selectedItemId}
          onSelectItem={handleSelectItem}
          onUploadImage={handleUploadImage}
          onRunInference={handleRunInference}
          isInferring={isInferring}
          datasetDir={datasetDir}
          isCollapsed={leftCollapsed}
          onToggleCollapse={() => setLeftCollapsed(!leftCollapsed)}
        />

        {/* Center Main Stage (View Mode Conditioned) */}
        <main className="flex-1 relative overflow-hidden flex flex-col">
          {/* Top Bar for Inference Execution */}
          {activeTab !== 'Analysis' && (
            <div className="h-10 px-4 bg-[#081321] border-b border-[#182a40] flex items-center justify-between z-10 shrink-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span className="text-slate-300 font-mono text-xs font-semibold">
                  {selectedItem?.filename || 'Select an acquisition'}
                </span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-400 text-[11px]">
                  {selectedItem?.dimensions || '1,250 × 650 px'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isInferring || !selectedItem}
                  onClick={() => handleRunInference(selectedItem, selectedItem?.status === 'processed')}
                  className={`px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 text-xs transition-all shadow-md ${
                    isInferring
                      ? 'bg-amber-600/60 text-amber-100 cursor-wait'
                      : selectedItem?.status === 'processed'
                      ? 'bg-[#183656] hover:bg-[#204975] text-cyan-300 border border-cyan-500/40'
                      : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 hover:scale-105'
                  }`}
                >
                  {isInferring ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />
                      <span>Running MambaMPD...</span>
                    </>
                  ) : selectedItem?.status === 'processed' ? (
                    <>
                      <Zap className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Re-run Detection</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      <span>Run Inference</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* VIEW TAB 1: Scientific Evaluation Mode (3-Panel Synchronized View) */}
          {activeTab === 'Evaluation' && (
            <div className="flex-1 w-full h-full relative overflow-hidden">
              <ScientificComparisonView
                selectedItem={selectedItem}
                previewUrl={previewUrl}
                maskPreviewUrl={maskPreviewUrl}
                gtPreviewUrl={gtPreviewUrl}
                diffPreviewUrl={diffPreviewUrl}
                groundTruthAvailable={groundTruthAvailable}
                metadata={metadata}
                metrics={metrics}
                layers={layers}
                opacity={opacity}
                onChangeOpacity={setOpacity}
                activeClassFilter={activeClassFilter}
                setActiveClassFilter={setActiveClassFilter}
              />
            </div>
          )}

          {/* VIEW TAB 2: Tactical Surveillance Map Mode */}
          {activeTab === 'Map' && (
            <div className="flex-1 w-full h-full relative overflow-hidden">
              <MapViewer
                geojson={geojson}
                metadata={metadata}
                previewUrl={previewUrl}
                maskPreviewUrl={maskPreviewUrl}
                layers={layers}
                opacity={opacity}
                blendMode={blendMode}
              />
            </div>
          )}

          {/* VIEW TAB 3: Scientific Analysis & Metrics Dashboard */}
          {activeTab === 'Analysis' && (
            <div className="flex-1 w-full h-full relative overflow-hidden">
              <ScientificAnalysisDashboard
                metrics={metrics}
                metadata={metadata}
                groundTruthAvailable={groundTruthAvailable}
              />
            </div>
          )}

          {/* VIEW TAB 4: Dedicated Scientific Exports Hub */}
          {activeTab === 'Exports' && (
            <div className="flex-1 w-full h-full overflow-y-auto bg-[#050b14] p-8 text-slate-100">
              <div className="max-w-4xl mx-auto space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                    <Download className="w-5 h-5 text-cyan-400" />
                    Scientific Export Hub
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Download authentic model artifacts, evaluation metrics, raw class-index masks, and geospatial vectors.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Export Item 1: Original SAR */}
                  <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-200">Original SAR Image</h4>
                      <p className="text-xs text-slate-400 mt-1">
                        High-resolution 8-bit Sentinel-1 SAR acquisition (PNG format).
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!metadata?.image_id}
                      onClick={() => handleExportArtifact('sar')}
                      className="mt-4 flex items-center justify-center gap-2 py-2 px-3 bg-[#13263b] hover:bg-[#1c3857] text-cyan-300 rounded-lg text-xs font-semibold border border-[#234266] transition-colors"
                    >
                      <Download className="w-4 h-4" /> Download Original SAR
                    </button>
                  </div>

                  {/* Export Item 2: Raw Class-Index Mask */}
                  <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-200">Raw Class-Index Mask</h4>
                      <p className="text-xs text-slate-400 mt-1">
                        1-channel 8-bit PNG preserving exact semantic class IDs (0=Sea, 1=Oil, 2=Look-alike, 3=Ship, 4=Land).
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!metadata?.image_id}
                      onClick={() => handleExportArtifact('mask_raw')}
                      className="mt-4 flex items-center justify-center gap-2 py-2 px-3 bg-[#13263b] hover:bg-[#1c3857] text-amber-300 rounded-lg text-xs font-semibold border border-[#234266] transition-colors"
                    >
                      <Download className="w-4 h-4" /> Download Raw Class-Index Mask
                    </button>
                  </div>

                  {/* Export Item 3: Colorized RGB Prediction Mask */}
                  <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-200">RGB Segmentation Mask</h4>
                      <p className="text-xs text-slate-400 mt-1">
                        Colorized PNG using centralized scientific palette.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!metadata?.image_id}
                      onClick={() => handleExportArtifact('mask_rgb')}
                      className="mt-4 flex items-center justify-center gap-2 py-2 px-3 bg-[#13263b] hover:bg-[#1c3857] text-red-300 rounded-lg text-xs font-semibold border border-[#234266] transition-colors"
                    >
                      <Download className="w-4 h-4" /> Download RGB Mask
                    </button>
                  </div>

                  {/* Export Item 4: GeoJSON Polygons */}
                  <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-200">GeoJSON Oil Spill Polygons</h4>
                      <p className="text-xs text-slate-400 mt-1">
                        RFC 7946 compliant FeatureCollection containing polygon geometries and physical area (km²).
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!metadata?.image_id}
                      onClick={() => handleExportArtifact('geojson')}
                      className="mt-4 flex items-center justify-center gap-2 py-2 px-3 bg-[#13263b] hover:bg-[#1c3857] text-cyan-300 rounded-lg text-xs font-semibold border border-[#234266] transition-colors"
                    >
                      <Download className="w-4 h-4" /> Download GeoJSON
                    </button>
                  </div>

                  {/* Export Item 5: Evaluation Metrics JSON */}
                  <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-200">Scientific Metrics & Confusion Matrix</h4>
                      <p className="text-xs text-slate-400 mt-1">
                        Pixel Accuracy, mIoU, per-class IoU/Prec/Recall/F1, and 5×5 confusion matrix JSON.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!metadata?.image_id || !groundTruthAvailable}
                      onClick={() => handleExportArtifact('metrics_json')}
                      className={`mt-4 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                        groundTruthAvailable
                          ? 'bg-[#13263b] hover:bg-[#1c3857] text-emerald-300 border-[#234266]'
                          : 'bg-[#0a121c] text-slate-600 border-transparent cursor-not-allowed'
                      }`}
                    >
                      <Download className="w-4 h-4" /> Download Metrics JSON
                    </button>
                  </div>

                  {/* Export Item 6: Detection Telemetry JSON */}
                  <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-200">Detection Telemetry & Satellite Specs</h4>
                      <p className="text-xs text-slate-400 mt-1">
                        Acquisition date, satellite sensor, polarization, resolution, SHA-256 hash, and latency.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!metadata?.image_id}
                      onClick={() => handleExportArtifact('stats_json')}
                      className="mt-4 flex items-center justify-center gap-2 py-2 px-3 bg-[#13263b] hover:bg-[#1c3857] text-slate-200 rounded-lg text-xs font-semibold border border-[#234266] transition-colors"
                    >
                      <Download className="w-4 h-4" /> Download Telemetry JSON
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Right Sidebar: Layer Management & Detection Information */}
        <LayersPanel
          layers={layers}
          onToggleLayer={handleToggleLayer}
          opacity={opacity}
          onChangeOpacity={setOpacity}
          blendMode={blendMode}
          onChangeBlendMode={setBlendMode}
          metadata={metadata}
          metrics={metrics}
          groundTruthAvailable={groundTruthAvailable}
          onExportArtifact={handleExportArtifact}
          isCollapsed={rightCollapsed}
          onToggleCollapse={() => setRightCollapsed(!rightCollapsed)}
        />
      </div>
    </div>
  );
}
