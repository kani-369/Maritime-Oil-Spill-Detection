"""FastAPI application for MambaMPD Geospatial Marine Oil Spill Detection & Scientific Evaluation."""

import os
import io
import json
import shutil
import tempfile
import datetime
from typing import Optional
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image
import numpy as np

from .schemas import DetectionResponse, HealthResponse, DetectionMetadata
from .services import (
    DetectionService,
    CACHE_DIR,
    find_dataset_images_dir,
    find_model_checkpoint,
    find_ground_truth_path,
)
from geospatial.palette import CLASS_DEFINITIONS, CLASS_RGBA_MAP, CLASS_RGB_MAP

app = FastAPI(
    title="MambaMPD Marine Oil Spill Monitoring & Scientific Evaluation Platform",
    description="Sentinel-1 SAR Oil Spill Semantic Segmentation (MambaMPD 5-Class) & Evaluation",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

service = DetectionService()


@app.get("/api/health", response_model=HealthResponse)
def health_check():
    import torch
    default_ckpt = service.default_checkpoint
    ckpt_exists = os.path.isfile(default_ckpt)
    ckpt_size_mb = round(os.path.getsize(default_ckpt) / (1024 * 1024), 2) if ckpt_exists else None

    cuda_avail = torch.cuda.is_available()
    mps_avail = hasattr(torch.backends, "mps") and torch.backends.mps.is_available()

    if cuda_avail:
        device_str = "cuda"
        dev_name = torch.cuda.get_device_name(0)
    elif mps_avail:
        device_str = "mps"
        dev_name = "Apple Silicon GPU (MPS)"
    else:
        device_str = "cpu"
        dev_name = "macOS CPU"

    dataset_dir = find_dataset_images_dir()
    dataset_count = 0
    if dataset_dir and os.path.isdir(dataset_dir):
        dataset_count = len([f for f in os.listdir(dataset_dir) if f.lower().endswith((".png", ".jpg", ".jpeg", ".tif"))])

    return HealthResponse(
        status="healthy",
        device=device_str,
        device_name=dev_name,
        cuda_available=cuda_avail,
        pytorch_version=torch.__version__,
        default_checkpoint_path=default_ckpt,
        checkpoint_exists=ckpt_exists,
        checkpoint_size_mb=ckpt_size_mb,
        dataset_dir=dataset_dir,
        dataset_count=dataset_count,
    )


@app.post("/api/detect", response_model=DetectionResponse)
async def detect_oil_spill(
    file: Optional[UploadFile] = File(None),
    file_path: Optional[str] = Form(None),
    checkpoint_path: Optional[str] = Form(None),
    oil_threshold: float = Form(0.5),
    min_pixel_area: int = Form(5),
    force_recompute: bool = Form(False),
):
    """Run real MambaMPD inference with content-hash caching, ground truth pairing, and metrics."""
    temp_path = None
    target_path = None
    filename = "input_raster"

    if file is not None and file.filename:
        filename = file.filename
        suffix = os.path.splitext(filename)[1] or ".tif"
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix, dir=CACHE_DIR) as tmp:
            shutil.copyfileobj(file.file, tmp)
            temp_path = tmp.name
        target_path = temp_path
    elif file_path and os.path.isfile(file_path):
        target_path = file_path
        filename = os.path.basename(file_path)
    else:
        ds_dir = find_dataset_images_dir()
        if ds_dir and os.path.isdir(ds_dir):
            for cand in sorted(os.listdir(ds_dir)):
                if cand.lower().endswith((".png", ".jpg", ".jpeg", ".tif")):
                    target_path = os.path.join(ds_dir, cand)
                    filename = cand
                    break
        if not target_path or not os.path.isfile(target_path):
            raise HTTPException(
                status_code=400,
                detail="Either upload a file or provide a valid 'file_path' on disk.",
            )

    try:
        res = service.process_raster_file(
            file_path=target_path,
            filename=filename,
            checkpoint_path=checkpoint_path,
            oil_threshold=oil_threshold,
            min_pixel_area=min_pixel_area,
            force_recompute=force_recompute,
        )

        metadata_obj = DetectionMetadata(**res["metadata"])
        return DetectionResponse(
            success=True,
            message="Detection and evaluation completed successfully.",
            metadata=metadata_obj,
            geojson=res["geojson"],
            metrics=res.get("metrics"),
            ground_truth_available=res.get("ground_truth_available", False),
            preview_url=res["preview_url"],
            mask_preview_url=res["mask_preview_url"],
            mask_raw_url=res.get("mask_raw_url"),
            gt_preview_url=res.get("gt_preview_url"),
            gt_raw_url=res.get("gt_raw_url"),
            diff_preview_url=res.get("diff_preview_url"),
            geojson_download_url=res["geojson_download_url"],
        )
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")
    finally:
        if temp_path and os.path.isfile(temp_path):
            try:
                os.remove(temp_path)
            except Exception:
                pass


@app.get("/api/preview/{image_id}")
def get_sar_preview(image_id: str):
    path = service.get_cached_file(image_id, "sar.png")
    if not path or not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="Preview image not found.")
    return FileResponse(path, media_type="image/png")


@app.get("/api/mask/{image_id}")
def get_mask_overlay(image_id: str):
    path = service.get_cached_file(image_id, "mask.png")
    if not path or not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="Colorized prediction mask not found.")
    return FileResponse(path, media_type="image/png")


@app.get("/api/mask-raw/{image_id}")
def get_mask_raw(image_id: str):
    path = service.get_cached_file(image_id, "mask_raw.png")
    if not path or not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="Raw class-index mask not found.")
    return FileResponse(
        path,
        media_type="image/png",
        filename=f"mambampd_raw_mask_{image_id}.png",
    )


@app.get("/api/groundtruth/{image_id}")
def get_groundtruth_preview(image_id: str):
    path = service.get_cached_file(image_id, "gt.png")
    if not path or not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="Ground truth mask unavailable for this image.")
    return FileResponse(path, media_type="image/png")


@app.get("/api/groundtruth-raw/{image_id}")
def get_groundtruth_raw(image_id: str):
    path = service.get_cached_file(image_id, "gt_raw.png")
    if not path or not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="Ground truth raw mask unavailable for this image.")
    return FileResponse(
        path,
        media_type="image/png",
        filename=f"mambampd_gt_raw_{image_id}.png",
    )


@app.get("/api/diff/{image_id}")
def get_diff_map(image_id: str):
    path = service.get_cached_file(image_id, "diff.png")
    if not path or not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="Difference map unavailable (requires ground truth).")
    return FileResponse(path, media_type="image/png")


@app.get("/api/download/{image_id}")
def download_geojson(image_id: str):
    path = service.get_cached_file(image_id, "geojson")
    if not path or not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="GeoJSON not found.")
    return FileResponse(
        path,
        media_type="application/geo+json",
        filename=f"mambampd_oil_spill_{image_id}.geojson",
    )


@app.get("/api/metrics/{image_id}")
def get_evaluation_metrics(image_id: str):
    meta_path = service.get_cached_file(image_id, "meta.json")
    if not meta_path or not os.path.isfile(meta_path):
        raise HTTPException(status_code=404, detail="Metadata not found.")
    with open(meta_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    return JSONResponse(content={
        "image_id": image_id,
        "ground_truth_available": data.get("ground_truth_available", False),
        "metrics": data.get("metrics"),
        "metadata": data.get("metadata"),
    })


@app.get("/api/export/{image_id}/{export_type}")
def export_artifact(image_id: str, export_type: str):
    """Unified scientific export endpoint for all 8 required formats."""
    if export_type == "sar":
        path = service.get_cached_file(image_id, "sar.png")
        if not path: raise HTTPException(404, "SAR image not found")
        return FileResponse(path, media_type="image/png", filename=f"sar_original_{image_id}.png")

    elif export_type == "mask_raw":
        path = service.get_cached_file(image_id, "mask_raw.png")
        if not path: raise HTTPException(404, "Raw class-index mask not found")
        return FileResponse(path, media_type="image/png", filename=f"mambampd_raw_mask_{image_id}.png")

    elif export_type == "mask_rgb":
        path = service.get_cached_file(image_id, "mask.png")
        if not path: raise HTTPException(404, "RGB prediction mask not found")
        return FileResponse(path, media_type="image/png", filename=f"mambampd_prediction_rgb_{image_id}.png")

    elif export_type == "gt_raw":
        path = service.get_cached_file(image_id, "gt_raw.png")
        if not path: raise HTTPException(404, "Ground truth raw mask not available")
        return FileResponse(path, media_type="image/png", filename=f"ground_truth_raw_{image_id}.png")

    elif export_type == "gt_rgb":
        path = service.get_cached_file(image_id, "gt.png")
        if not path: raise HTTPException(404, "Ground truth RGB mask not available")
        return FileResponse(path, media_type="image/png", filename=f"ground_truth_rgb_{image_id}.png")

    elif export_type == "geojson":
        path = service.get_cached_file(image_id, "geojson")
        if not path: raise HTTPException(404, "GeoJSON not found")
        return FileResponse(path, media_type="application/geo+json", filename=f"oil_spill_polygons_{image_id}.geojson")

    elif export_type == "metrics_json":
        meta_path = service.get_cached_file(image_id, "meta.json")
        if not meta_path: raise HTTPException(404, "Metrics not found")
        with open(meta_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return JSONResponse(
            content=data.get("metrics") or {"message": "Ground truth unavailable"},
            headers={"Content-Disposition": f"attachment; filename=evaluation_metrics_{image_id}.json"}
        )

    elif export_type == "stats_json":
        meta_path = service.get_cached_file(image_id, "meta.json")
        if not meta_path: raise HTTPException(404, "Telemetry not found")
        with open(meta_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        return JSONResponse(
            content=data.get("metadata") or {},
            headers={"Content-Disposition": f"attachment; filename=detection_telemetry_{image_id}.json"}
        )

    raise HTTPException(400, f"Unknown export type: {export_type}")


@app.get("/api/image")
def get_image(
    path: str = Query(..., description="Absolute or relative path to image file"),
    thumb: bool = Query(False, description="Whether to downscale to thumbnail"),
    colorize: bool = Query(False, description="Whether this is a 1D mask to colorize with centralized palette"),
):
    """Safely serve an image or mask from the dataset or cache."""
    clean_path = os.path.abspath(path)
    if not os.path.isfile(clean_path):
        raise HTTPException(status_code=404, detail="Image file not found.")

    try:
        pil_img = Image.open(clean_path)
        if colorize:
            arr = np.array(pil_img)
            h, w = arr.shape[:2]
            rgba = np.zeros((h, w, 4), dtype=np.uint8)
            for cid, (r, g, b, a) in CLASS_RGBA_MAP.items():
                rgba[arr == cid] = (r, g, b, a)
            pil_img = Image.fromarray(rgba, mode="RGBA")

        if thumb:
            pil_img.thumbnail((128, 128))

        buf = io.BytesIO()
        fmt = "PNG" if (colorize or clean_path.lower().endswith(".png")) else "JPEG"
        pil_img.save(buf, format=fmt, quality=85)
        buf.seek(0)
        if thumb or colorize:
            return Response(content=buf.getvalue(), media_type=f"image/{fmt.lower()}")
        return FileResponse(clean_path)
    except Exception:
        return FileResponse(clean_path)


@app.get("/api/samples")
def get_sample_files():
    """List real dataset test images from local workspace and check GT availability."""
    dataset_dir = find_dataset_images_dir()
    sample_dirs = [dataset_dir] if dataset_dir else []
    sample_dirs.extend([
        "data/M4D_MambaMPD_corrected/test/images",
        "data/M4D/test/images",
        "data/test/images",
        "test/images",
        "sample_data",
    ])

    seen_files = set()
    items = []

    for d in sample_dirs:
        if not d or not os.path.isdir(d):
            continue
        try:
            files = sorted(os.listdir(d))
        except Exception:
            continue

        for f in files:
            if not f.lower().endswith((".jpg", ".jpeg", ".png", ".tif", ".tiff")):
                continue
            if f in seen_files:
                continue
            seen_files.add(f)

            full_path = os.path.join(d, f)
            gt_path = find_ground_truth_path(f, full_path)
            has_gt = gt_path is not None and os.path.isfile(gt_path)

            dims = "1,250 × 650"
            try:
                with Image.open(full_path) as im:
                    dims = f"{im.width:,} × {im.height:,}"
            except Exception:
                pass

            item_id = f"item-{len(items) + 1:03d}"
            mtime = os.path.getmtime(full_path)
            dt_str = datetime.date.fromtimestamp(mtime).strftime("%Y %b %d")

            items.append({
                "id": item_id,
                "filename": f,
                "file_path": os.path.abspath(full_path),
                "date": dt_str,
                "satellite": "Sentinel-1A" if "s1" in f.lower() else "Sentinel-1 SAR",
                "resolution": "10 m",
                "dimensions": dims,
                "status": "ready",
                "has_ground_truth": has_gt,
                "ground_truth_path": gt_path,
                "thumbnailUrl": f"/api/image?path={full_path}&thumb=true",
                "previewUrl": f"/api/image?path={full_path}",
            })

    return {
        "dataset_dir": dataset_dir,
        "total_samples": len(items),
        "samples": items,
    }


# Static assets serving for frontend (built React SPA)
FRONTEND_DIST = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
if os.path.isdir(FRONTEND_DIST):
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
