# MambaMPD — Maritime Oil Spill Monitoring & Scientific Evaluation Platform

A deep-learning semantic segmentation and scientific evaluation platform for **Sentinel-1 Synthetic Aperture Radar (SAR)** marine oil-spill detection, powered by **MambaMPD** (Frequency-Aware Attention `FAA`, Visual State Space `VSS/VMamba-Tiny` encoder, Edge-Guided Attention `EGA`, and `SE-ResDecoder`).

Designed to run natively on **macOS (Apple Silicon / CPU)**, **Windows / Linux (NVIDIA CUDA)**, and **cloud notebooks**, combining a **FastAPI** inference & evaluation backend with a **React + Tailwind CSS** scientific inspection interface.

---

## Key Capabilities

### 1. Model & Preprocessing Fidelity
- **Untouched Architecture & Weights**: Executes your trained `final_model.pth` checkpoint in `eval()` mode under `torch.no_grad()` without altering the model architecture, weights, or class definitions.
- **Exact M4D Preprocessing**:
  - Preserves exact 8-bit SAR pixel intensities for standard JPG/PNG inputs and normalizes multi-band/floating-point GeoTIFF rasters via `rasterio`.
  - Applies exact M4D normalization: `(image / 255.0 - 0.5185) / 0.1970`.
  - Uses reversible divisible-by-32 reflection padding and exact unpadding for 1-to-1 pixel alignment.
- **Cross-Platform Execution**:
  - **NVIDIA GPU (`cuda`)**: Uses `mamba_ssm` CUDA kernels when installed, or automatically falls back to the pure-PyTorch selective scan on `cuda` (helpful on native Windows where `mamba-ssm` compilation can be skipped).
  - **macOS (`cpu`)**: Runs a TorchScript-compiled (`@torch.jit.script`) chunked `O(L)` selective scan loop for ~2.7× faster execution without Python loop overhead or Metal command-buffer out-of-memory issues.

### 2. Dedicated Scientific Workspaces
- **Evaluation Mode (3-Panel Synchronized Workspace)**:
  - **Side-by-Side**: Synchronized pan/zoom across **Original Sentinel-1 SAR**, **Ground Truth (M4D `labels_1D`)**, and **MambaMPD Prediction**. Displays *"Ground Truth Unavailable"* for unannotated uploads rather than fabricating masks.
  - **Overlay Mode**: Independent opacity controls for Prediction on SAR, Ground Truth on SAR, or dual comparison.
  - **Difference Map**: Pixel-wise comparison highlighting **True Positives**, **False Positives**, **False Negatives**, and correct background.
  - **Class Isolation**: Filter and inspect individual semantic classes.
- **Surveillance Map Mode (Tactical SAR Canvas)**:
  - Direct high-resolution SAR inspection canvas with smooth pan/zoom, `1:1` pixel view, layer blending, golden-yellow vector oil-spill polygon outlines, and interactive detection telemetry cards.
- **Metrics Dashboard**:
  - Computes **Overall Pixel Accuracy**, **Mean IoU (mIoU)**, **Per-Class IoU / Precision / Recall / F1-Score**, **5×5 Confusion Matrix**, **Oil Spill Area Comparison (km²)**, and **Predicted vs. Ground-Truth Class Distribution** when ground truth is available.
  - Never substitutes softmax confidence for ground-truth accuracy.

### 3. Centralized 5-Class Semantic Palette
Defined consistently across backend ([geospatial/palette.py](geospatial/palette.py)) and frontend ([frontend/src/classConfig.js](frontend/src/classConfig.js)):

| Class ID | Semantic Class | Display Color | Hex |
| :---: | :--- | :--- | :--- |
| `0` | Sea Surface | Slate | `#64748B` |
| `1` | Oil Spill | Crimson Red | `#FF3B30` |
| `2` | Look-alike | Amber | `#F5A623` |
| `3` | Ship | Cyan | `#00B8D9` |
| `4` | Land | Earthy Brown | `#A66A3F` |

### 4. Deterministic Caching, Race-Condition Safety & Diagnostics
- **Content-Hash Caching**: Caches inference artifacts by SHA-256 hash of `(image_bytes + checkpoint + threshold + min_pixel_area)` for sub-millisecond repeat retrieval.
- **Race-Condition Guard**: Sequence-tracked async requests ensure switching images never overwrites the active view with a stale prediction.
- **Structured Telemetry**: Every inference logs filename, unique ID, SHA-256 hash, input/output dimensions, checkpoint, compute backend, latency, class pixel counts/percentages, and evaluation metrics.

### 5. Scientific Exports
Export per-image artifacts directly from the **Layer Management** panel or **Scientific Exports** tab:
- Original SAR Image (`.png`)
- **Raw 1D Class-Index Mask** (`.png`, single-channel `uint8` preserving exact class IDs `0–4`)
- Colorized RGB Prediction Mask (`.png`)
- Ground Truth Mask — Raw & RGB (when available)
- RFC 7946 GeoJSON Oil Spill Polygons (`.geojson`)
- Evaluation Metrics & Confusion Matrix (`.json`)
- Detection Telemetry & Satellite Metadata (`.json`)

---

## Directory Layout

```text
MambaMPD/
├── geospatial/                     # Core Inference, Preprocessing & Geospatial Pipeline
│   ├── inference_engine.py         # MambaMPD runner (CUDA / TorchScript CPU selective scan)
│   ├── preprocessor.py             # Exact M4D normalization & reversible divisible-by-32 padding
│   ├── raster_io.py                # GeoTIFF / SAR image loading & channel preparation
│   ├── palette.py                  # Centralized 5-class semantic palette & colorizer
│   ├── vectorizer.py               # OpenCV / Rasterio oil-spill polygon vectorization
│   └── area_calculator.py          # Geodesic (WGS84) & pixel-resolution area calculation
├── server/                         # FastAPI Backend
│   ├── main.py                     # REST & export endpoints + SPA static serving
│   ├── services.py                 # Content-hash caching, GT pairing, metrics & diagnostics
│   └── schemas.py                  # Pydantic response schemas
├── frontend/                       # React + Vite + Tailwind CSS Scientific UI
│   ├── src/
│   │   ├── classConfig.js          # Centralized frontend 5-class palette
│   │   ├── App.jsx                 # State management & race-condition-safe inference orchestration
│   │   └── components/
│   │       ├── Navbar.jsx
│   │       ├── ProjectItemsPanel.jsx
│   │       ├── ScientificComparisonView.jsx
│   │       ├── ScientificAnalysisDashboard.jsx
│   │       ├── MapViewer.jsx
│   │       └── LayersPanel.jsx
│   └── package.json
├── models/                         # MambaMPD Architecture (FAA, VSSMEncoder, EGA, SE-ResDecoder)
├── tests/
│   └── acceptance_test.py          # End-to-end numerical & pipeline acceptance suite
├── launch_app.py                   # Turnkey local launcher (builds UI if needed + opens browser)
├── train.py                        # Training script
├── eval.py                         # Batch M4D evaluation script
└── requirements.txt                # Python dependencies
```

---

## Quick Start

### 1. Environment Setup
```bash
git clone https://github.com/kani-369/Maritime-Oil-Spill-Detection.git
cd Maritime-Oil-Spill-Detection

python3 -m venv .venv
source .venv/bin/activate        # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

> **Optional (Linux / WSL2 with NVIDIA GPU):** Install native CUDA kernels for maximum speed:
> ```bash
> pip install causal-conv1d>=1.1.0 mamba-ssm>=1.1.0 --no-build-isolation
> ```
> If `mamba-ssm` is not installed (e.g., on macOS or native Windows), the inference engine automatically uses the built-in pure-PyTorch fallback.

### 2. Checkpoint & Dataset Placement
Place your trained checkpoint (`final_model.pth`) and M4D dataset in one of the auto-detected locations, or specify them via environment variables:
- **Checkpoint**: `./final_model.pth`, `~/Downloads/final_model.pth`, or set `MAMBAMPD_CHECKPOINT=/path/to/final_model.pth`
- **Dataset**: `./data/M4D_MambaMPD_corrected/test/images` (with sibling `labels_1D/`), or set `MAMBAMPD_DATASET_DIR=/path/to/test/images`

### 3. Launch the Application
```bash
python launch_app.py
```
This builds the frontend (if `frontend/dist` is missing or outdated), starts the FastAPI server at `http://127.0.0.1:8000`, and opens the interface in your default browser.

*(To force a frontend rebuild, run `python launch_app.py --rebuild`.)*

---

## Development Mode (Separate Frontend & Backend)

```bash
# Terminal 1: FastAPI backend
uvicorn server.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2: Vite React dev server
cd frontend
npm install
npm run dev
```

---

## Acceptance Tests

Run the automated validation suite to verify distinct per-image predictions, ground-truth pairing, evaluation metrics, raw `0–4` mask integrity, difference maps, and content-hash caching:

```bash
python tests/acceptance_test.py
```

---

## Key API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Hardware backend, PyTorch version, checkpoint & dataset status |
| `GET` | `/api/samples` | Lists available SAR test images and ground-truth availability |
| `POST` | `/api/detect` | Runs MambaMPD inference, vectorization, GT pairing & metrics |
| `GET` | `/api/metrics/{image_id}` | Returns cached evaluation metrics and confusion matrix |
| `GET` | `/api/export/{image_id}/{type}` | Downloads `sar`, `mask_raw`, `mask_rgb`, `gt_raw`, `gt_rgb`, `geojson`, `metrics_json`, or `stats_json` |
