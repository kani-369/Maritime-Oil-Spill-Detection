import React from 'react';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Percent,
  Layers,
  HelpCircle,
  FileText,
} from 'lucide-react';
import { CLASS_DEFINITIONS } from '../classConfig';

export default function ScientificAnalysisDashboard({
  metrics,
  metadata,
  groundTruthAvailable,
}) {
  if (!metrics || !groundTruthAvailable) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 bg-[#050b14] text-slate-400 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#091524] border border-[#1b3552] flex items-center justify-center mb-4 text-amber-400">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h3 className="text-base font-bold text-slate-200 mb-2">
          Ground Truth Reference Unavailable
        </h3>
        <p className="max-w-md text-xs text-slate-400 leading-relaxed mb-4">
          This image was uploaded as an unannotated or custom scene without a paired 1D ground-truth mask.
          Per scientific standards, accuracy, mIoU, and confusion matrices cannot be computed without verified ground-truth labels.
        </p>
        <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-4 max-w-sm text-left text-xs space-y-2">
          <div className="flex items-center gap-2 text-cyan-300 font-semibold">
            <HelpCircle className="w-4 h-4" />
            <span>Research Principle</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Model confidence ({Math.round((metadata?.model_confidence || 0.9) * 100)}%) is an internal softmax measure and must never be substituted for ground-truth accuracy.
          </p>
        </div>
      </div>
    );
  }

  const { overall_accuracy, mean_iou, per_class, oil_spill_evaluation, confusion_matrix } = metrics;

  return (
    <div className="h-full overflow-y-auto bg-[#050b14] p-6 text-slate-100 space-y-6">
      {/* 1. Header Banner */}
      <div className="flex items-center justify-between pb-4 border-b border-[#1b3552]">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            Scientific Evaluation & Segmentation Performance
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            M4D Benchmark Evaluation against Verified Ground Truth Reference (Single-Channel Indexed Class Labels)
          </p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-950/60 border border-emerald-500/40 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Ground Truth Verified</span>
        </div>
      </div>

      {/* 2. Top-Level Metric KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-3.5 shadow-lg">
          <span className="text-[11px] text-slate-400 uppercase font-semibold">Overall Pixel Accuracy</span>
          <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">
            {overall_accuracy.toFixed(2)}%
          </div>
          <span className="text-[10px] text-slate-500 mt-0.5 block">Total pixels correctly classified</span>
        </div>

        <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-3.5 shadow-lg">
          <span className="text-[11px] text-slate-400 uppercase font-semibold">Mean IoU (mIoU)</span>
          <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
            {mean_iou.toFixed(2)}%
          </div>
          <span className="text-[10px] text-slate-500 mt-0.5 block">Macro-averaged over all 5 classes</span>
        </div>

        <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-3.5 shadow-lg">
          <span className="text-[11px] text-slate-400 uppercase font-semibold">Oil Spill IoU</span>
          <div className="text-2xl font-bold font-mono text-red-400 mt-1">
            {oil_spill_evaluation.iou.toFixed(2)}%
          </div>
          <span className="text-[10px] text-slate-500 mt-0.5 block">Class 1 Jaccard Index</span>
        </div>

        <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-3.5 shadow-lg">
          <span className="text-[11px] text-slate-400 uppercase font-semibold">Oil Spill Precision</span>
          <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
            {oil_spill_evaluation.precision.toFixed(2)}%
          </div>
          <span className="text-[10px] text-slate-500 mt-0.5 block">TP / (TP + FP)</span>
        </div>

        <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-3.5 shadow-lg">
          <span className="text-[11px] text-slate-400 uppercase font-semibold">Oil Spill Recall</span>
          <div className="text-2xl font-bold font-mono text-indigo-400 mt-1">
            {oil_spill_evaluation.recall.toFixed(2)}%
          </div>
          <span className="text-[10px] text-slate-500 mt-0.5 block">TP / (TP + FN)</span>
        </div>

        <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-3.5 shadow-lg">
          <span className="text-[11px] text-slate-400 uppercase font-semibold">Oil Spill F1-Score</span>
          <div className="text-2xl font-bold font-mono text-pink-400 mt-1">
            {oil_spill_evaluation.f1.toFixed(2)}%
          </div>
          <span className="text-[10px] text-slate-500 mt-0.5 block">Harmonic Mean (P & R)</span>
        </div>
      </div>

      {/* 3. Physical Area Evaluation Comparison (Oil Spill Specific) */}
      <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-5 shadow-lg">
        <h3 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          Oil Spill Surface Extent & Area Comparison (10 m Resolution)
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[#060c16] border border-[#142336] p-3.5 rounded-lg">
            <span className="text-xs text-slate-400">Predicted Slick Area</span>
            <div className="text-xl font-mono font-bold text-slate-100 mt-1">
              {oil_spill_evaluation.pred_area_km2.toFixed(4)} km²
            </div>
            <span className="text-[10px] text-slate-500">{oil_spill_evaluation.tp_pixels + oil_spill_evaluation.fp_pixels} pixels</span>
          </div>

          <div className="bg-[#060c16] border border-[#142336] p-3.5 rounded-lg">
            <span className="text-xs text-slate-400">Ground-Truth Slick Area</span>
            <div className="text-xl font-mono font-bold text-emerald-400 mt-1">
              {oil_spill_evaluation.gt_area_km2.toFixed(4)} km²
            </div>
            <span className="text-[10px] text-slate-500">{oil_spill_evaluation.tp_pixels + oil_spill_evaluation.fn_pixels} pixels</span>
          </div>

          <div className="bg-[#060c16] border border-[#142336] p-3.5 rounded-lg">
            <span className="text-xs text-slate-400">False Positive Area</span>
            <div className="text-xl font-mono font-bold text-amber-400 mt-1">
              {oil_spill_evaluation.fp_area_km2.toFixed(4)} km²
            </div>
            <span className="text-[10px] text-slate-500">{oil_spill_evaluation.fp_pixels} false alarm pixels</span>
          </div>

          <div className="bg-[#060c16] border border-[#142336] p-3.5 rounded-lg">
            <span className="text-xs text-slate-400">False Negative Area</span>
            <div className="text-xl font-mono font-bold text-pink-400 mt-1">
              {oil_spill_evaluation.fn_area_km2.toFixed(4)} km²
            </div>
            <span className="text-[10px] text-slate-500">{oil_spill_evaluation.fn_pixels} undetected pixels</span>
          </div>
        </div>
      </div>

      {/* 4. Per-Class Performance Table & Class Distribution Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Table: Per-Class Evaluation */}
        <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-5 shadow-lg">
          <h3 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-cyan-400" />
            Per-Class Segmentation Evaluation
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-slate-400 border-b border-[#1b3552]">
                  <th className="pb-2">Class</th>
                  <th className="pb-2 text-right">IoU</th>
                  <th className="pb-2 text-right">Precision</th>
                  <th className="pb-2 text-right">Recall</th>
                  <th className="pb-2 text-right">F1-Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#142336]">
                {per_class.map((c) => (
                  <tr key={c.class_id} className="hover:bg-[#0c1c2e] transition-colors">
                    <td className="py-2.5 font-medium flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
                      <span>{c.name}</span>
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold text-slate-200">{c.iou.toFixed(1)}%</td>
                    <td className="py-2.5 text-right font-mono text-slate-300">{c.precision.toFixed(1)}%</td>
                    <td className="py-2.5 text-right font-mono text-slate-300">{c.recall.toFixed(1)}%</td>
                    <td className="py-2.5 text-right font-mono font-semibold text-cyan-300">{c.f1.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Chart: Class Distribution (Predicted vs Ground Truth) */}
        <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-5 shadow-lg">
          <h3 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2">
            <Percent className="w-4 h-4 text-cyan-400" />
            Class Pixel Distribution (Ground Truth vs Prediction)
          </h3>
          <div className="space-y-4">
            {per_class.map((c) => (
              <div key={c.class_id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.hex }} />
                    <span className="text-slate-200">{c.name}</span>
                  </span>
                  <div className="flex items-center gap-3 text-[11px] font-mono">
                    <span className="text-emerald-400">GT: {c.gt_percentage.toFixed(1)}%</span>
                    <span className="text-cyan-400">Pred: {c.pred_percentage.toFixed(1)}%</span>
                  </div>
                </div>
                {/* Two stacked comparison bars */}
                <div className="space-y-1">
                  {/* Ground Truth Bar */}
                  <div className="h-1.5 w-full bg-[#060c16] rounded-full overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(c.gt_percentage, 0.5))}%` }}
                      title={`GT: ${c.gt_pixels.toLocaleString()} pixels`}
                    />
                  </div>
                  {/* Prediction Bar */}
                  <div className="h-1.5 w-full bg-[#060c16] rounded-full overflow-hidden flex">
                    <div
                      className="h-full bg-cyan-400 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(c.pred_percentage, 0.5))}%` }}
                      title={`Pred: ${c.pred_pixels.toLocaleString()} pixels`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 mt-4 pt-3 border-t border-[#1b3552] text-[11px] text-slate-400 justify-end">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-1.5 rounded-full bg-emerald-500" /> Ground Truth
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-1.5 rounded-full bg-cyan-400" /> MambaMPD Prediction
            </span>
          </div>
        </div>
      </div>

      {/* 5. 5x5 Confusion Matrix */}
      {confusion_matrix && (
        <div className="bg-[#091524] border border-[#1b3552] rounded-xl p-5 shadow-lg">
          <h3 className="text-sm font-bold text-slate-100 mb-2 flex items-center gap-2">
            <FileText className="w-4 h-4 text-cyan-400" />
            5×5 Semantic Class Confusion Matrix
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Rows represent Ground-Truth classes; Columns represent MambaMPD Predicted classes. Values are pixel counts.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-center border-collapse">
              <thead>
                <tr>
                  <th className="p-2 text-left text-slate-400 border border-[#1b3552]">GT \ Pred</th>
                  {CLASS_DEFINITIONS.map((c) => (
                    <th key={c.id} className="p-2 border border-[#1b3552] text-slate-300 font-medium">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {confusion_matrix.map((row, rowIdx) => {
                  const rowSum = row.reduce((a, b) => a + b, 0);
                  const gtClass = CLASS_DEFINITIONS[rowIdx];
                  return (
                    <tr key={rowIdx}>
                      <td className="p-2 text-left font-medium text-slate-300 border border-[#1b3552] bg-[#0c1a2b]">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: gtClass.hex }} />
                          {gtClass.name}
                        </span>
                      </td>
                      {row.map((val, colIdx) => {
                        const isDiagonal = rowIdx === colIdx;
                        const pctOfRow = rowSum > 0 ? (val / rowSum) * 100 : 0;
                        return (
                          <td
                            key={colIdx}
                            className={`p-2.5 border border-[#1b3552] font-mono text-[11px] ${
                              isDiagonal
                                ? 'bg-emerald-950/40 text-emerald-300 font-bold'
                                : val > 0
                                ? 'bg-[#091829] text-slate-300'
                                : 'text-slate-600'
                            }`}
                            title={`${gtClass.name} -> ${CLASS_DEFINITIONS[colIdx].name}: ${val.toLocaleString()} px (${pctOfRow.toFixed(1)}%)`}
                          >
                            <div>{val.toLocaleString()}</div>
                            {val > 0 && (
                              <div className="text-[9px] opacity-70">{pctOfRow.toFixed(1)}%</div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
