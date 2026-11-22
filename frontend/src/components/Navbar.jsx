import React from 'react';
import {
  Waves,
  Map as MapIcon,
  SplitSquareVertical,
  BarChart3,
  FileDown,
  Settings,
  User,
  Cpu,
  CheckCircle2,
} from 'lucide-react';

export default function Navbar({ activeTab = 'Evaluation', onSelectTab, health = null }) {
  const tabs = [
    { name: 'Evaluation', label: 'Evaluation Mode', icon: SplitSquareVertical },
    { name: 'Map', label: 'Surveillance Map', icon: MapIcon },
    { name: 'Analysis', label: 'Metrics Dashboard', icon: BarChart3 },
    { name: 'Exports', label: 'Scientific Exports', icon: FileDown },
  ];

  const hasCheckpoint = health?.checkpoint_exists;
  const isCuda = health?.cuda_available;
  const isMps = health?.device === 'mps';
  const deviceName = health?.device_name || (isCuda ? 'NVIDIA GPU' : (isMps ? 'Apple Silicon' : 'macOS CPU'));
  const hardwareLabel = isCuda ? 'CUDA' : (isMps ? 'Apple Silicon' : 'macOS CPU');
  const checkpointName = hasCheckpoint ? 'final_model.pth' : 'MambaMPD Checkpoint';

  return (
    <header className="h-14 bg-[#09131f] border-b border-[#182a40] px-4 flex items-center justify-between shrink-0 z-30 select-none">
      {/* Left: Brand & Title */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 shadow-md shadow-cyan-500/20">
          <Waves className="w-5 h-5 fill-current" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-wider text-slate-100 uppercase flex items-center gap-2">
            Maritime Oil Spill Monitoring System
          </h1>
          <p className="text-[10px] text-slate-400 font-medium">
            Sentinel-1 SAR &bull; MambaMPD (5-Class Semantic Segmentation) &bull; Scientific Evaluation
          </p>
        </div>
      </div>

      {/* Center: Top Navigation Tabs (Separate Dedicated Modes) */}
      <div className="flex items-center gap-1 bg-[#0d1a2d] p-1 rounded-lg border border-[#1c304a]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.name;
          return (
            <button
              key={tab.name}
              type="button"
              onClick={() => onSelectTab && onSelectTab(tab.name)}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                isActive
                  ? 'bg-[#1b3a5c] text-cyan-400 shadow-sm border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-[#132338]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Right: Status Pill & Controls */}
      <div className="flex items-center gap-2.5">
        {/* Model & Checkpoint Status Badge */}
        <div
          title={hasCheckpoint ? `Loaded Checkpoint: ${health?.default_checkpoint_path}` : 'Default Checkpoint'}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            hasCheckpoint
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
              : 'bg-amber-950/40 border-amber-500/40 text-amber-300'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              hasCheckpoint ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`}
          />
          <span className="text-[11px] font-mono font-medium">
            {checkpointName}
          </span>
        </div>

        {/* Hardware Acceleration Badge */}
        <div
          title={`Compute Device: ${deviceName}`}
          className="flex items-center gap-1.5 bg-[#0d1a2d] border border-[#1c304a] px-2.5 py-1 rounded-full text-xs font-medium text-slate-300"
        >
          <Cpu className="w-3 h-3 text-cyan-400" />
          <span className="text-[11px] font-mono">
            {hardwareLabel}
          </span>
        </div>
      </div>
    </header>
  );
}
