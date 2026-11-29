import React, { useRef, useState } from 'react';
import { MoveHorizontal, Eraser, Paintbrush, RotateCcw, Undo2, ZoomIn, ZoomOut } from 'lucide-react';
import { BackdropPreset, BrushStroke, ProcessedResult } from '../utils/bgRemover';

export type ViewportMode = 'split' | 'result' | 'mask' | 'brush';

interface StudioViewportProps {
  originalSrc: string;
  title: string;
  processed: ProcessedResult | null;
  isProcessing: boolean;
  viewMode: ViewportMode;
  onViewModeChange: (mode: ViewportMode) => void;
  activeBackdrop: BackdropPreset;
  customColor: string;
  brushStrokes: BrushStroke[];
  onAddBrushStroke: (stroke: BrushStroke) => void;
  onUndoBrushStroke: () => void;
  onClearBrushStrokes: () => void;
  checkerboardLight: boolean;
  onToggleCheckerboardLight: () => void;
}

export const StudioViewport: React.FC<StudioViewportProps> = ({
  originalSrc,
  title,
  processed,
  isProcessing,
  viewMode,
  onViewModeChange,
  activeBackdrop,
  customColor,
  brushStrokes,
  onAddBrushStroke,
  onUndoBrushStroke,
  onClearBrushStrokes,
  checkerboardLight,
  onToggleCheckerboardLight,
}) => {
  const [splitPos, setSplitPos] = useState<number>(52);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const [brushMode, setBrushMode] = useState<'erase' | 'restore'>('erase');
  const [brushRadiusPct, setBrushRadiusPct] = useState<number>(0.035);
  const [isPainting, setIsPainting] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [imgError, setImgError] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageFrameRef = useRef<HTMLDivElement>(null);

  const handlePointerMoveSplit = (clientX: number) => {
    if (!imageFrameRef.current) return;
    const rect = imageFrameRef.current.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    setSplitPos(Math.round((relX / Math.max(1, rect.width)) * 1000) / 10);
  };

  const applyBrushAtClientPoint = (clientX: number, clientY: number) => {
    if (!imageFrameRef.current) return;
    const rect = imageFrameRef.current.getBoundingClientRect();
    const normX = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const normY = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    onAddBrushStroke({
      x: normX,
      y: normY,
      radius: brushRadiusPct,
      mode: brushMode,
    });
  };

  const handleFramePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (viewMode === 'split') {
      setIsDraggingSplit(true);
      handlePointerMoveSplit(e.clientX);
    } else if (viewMode === 'brush') {
      setIsPainting(true);
      applyBrushAtClientPoint(e.clientX, e.clientY);
    }
  };

  const handleFramePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (imageFrameRef.current) {
      const rect = imageFrameRef.current.getBoundingClientRect();
      setCursorPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }
    if (viewMode === 'split' && isDraggingSplit) {
      handlePointerMoveSplit(e.clientX);
    } else if (viewMode === 'brush' && isPainting) {
      applyBrushAtClientPoint(e.clientX, e.clientY);
    }
  };

  const handleFramePointerUp = () => {
    setIsDraggingSplit(false);
    setIsPainting(false);
  };

  const isTransparent = !customColor && activeBackdrop.type === 'transparent';
  const resultDisplayUrl = processed
    ? isTransparent
      ? processed.cutoutDataUrl
      : processed.compositedDataUrl
    : originalSrc;

  return (
    <div className="flex flex-col bg-[#0D1120] border border-indigo-950/90 rounded-2xl overflow-hidden">
      {/* Studio Viewport Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-indigo-950/90 bg-[#0A0D18]">
        {/* Mode Selector Tabs */}
        <div className="flex items-center gap-1 p-1 bg-[#12172B] rounded-lg border border-indigo-950/80">
          {(
            [
              { id: 'split', label: 'Split Compare' },
              { id: 'result', label: 'Cutout Result' },
              { id: 'mask', label: 'Alpha Matte' },
              { id: 'brush', label: 'Refine Brush' },
            ] as { id: ViewportMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onViewModeChange(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === tab.id
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Telemetry & Zoom Controls (Unboxed metadata per Zero-Pill rule) */}
        <div className="flex items-center gap-4 text-xs text-slate-400">
          {processed && (
            <div className="hidden sm:flex items-center gap-2 font-mono tabular-nums text-slate-400">
              <span>
                {processed.width} × {processed.height} px
              </span>
              <span aria-hidden="true">·</span>
              <span>Subject {processed.foregroundCoveragePct}%</span>
              <span aria-hidden="true">·</span>
              <span>{processed.processingTimeMs} ms</span>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {isTransparent && (
              <button
                type="button"
                onClick={onToggleCheckerboardLight}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-300 bg-[#13192E] hover:bg-[#1B2340] border border-indigo-950/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Toggle dark or light transparency checkerboard"
              >
                {checkerboardLight ? 'Light Grid' : 'Dark Grid'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
              disabled={zoomLevel <= 1}
              className="p-1.5 text-slate-400 hover:text-white disabled:opacity-40 bg-[#13192E] border border-indigo-950/80 rounded-md transition-colors cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono tabular-nums text-xs text-slate-300 w-11 text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
              disabled={zoomLevel >= 2}
              className="p-1.5 text-slate-400 hover:text-white disabled:opacity-40 bg-[#13192E] border border-indigo-950/80 rounded-md transition-colors cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Contextual Brush Bar when in Refine Brush mode */}
      {viewMode === 'brush' && (
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-2.5 bg-[#10162A] border-b border-indigo-950/80 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBrushMode('erase')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                brushMode === 'erase'
                  ? 'bg-rose-600/90 text-white'
                  : 'bg-[#171F3A] text-slate-300 hover:text-white'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              Erase Background
            </button>
            <button
              type="button"
              onClick={() => setBrushMode('restore')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                brushMode === 'restore'
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#171F3A] text-slate-300 hover:text-white'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              Restore Subject
            </button>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-slate-300 whitespace-nowrap">
              <span>Brush Size</span>
              <input
                type="range"
                min="0.012"
                max="0.09"
                step="0.004"
                value={brushRadiusPct}
                onChange={(e) => setBrushRadiusPct(parseFloat(e.target.value))}
                className="w-24 accent-[#7C3AED] cursor-pointer"
              />
              <span className="font-mono tabular-nums text-slate-400 w-8">
                {Math.round(brushRadiusPct * 1000)}
              </span>
            </label>

            <button
              type="button"
              onClick={onUndoBrushStroke}
              disabled={brushStrokes.length === 0}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#171F3A] text-slate-300 hover:text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={onClearBrushStrokes}
              disabled={brushStrokes.length === 0}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#171F3A] text-slate-300 hover:text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Brush
            </button>
          </div>
        </div>
      )}

      {/* Main Interactive Stage */}
      <div
        ref={containerRef}
        className={`relative flex items-center justify-center min-h-[440px] sm:min-h-[520px] p-6 overflow-hidden select-none ${
          checkerboardLight ? 'alpha-checkerboard-light' : 'alpha-checkerboard'
        }`}
      >
        {imgError ? (
          <div className="flex flex-col items-center justify-center p-12 text-center bg-[#12172B] border border-indigo-900/60 rounded-xl max-w-md">
            <p className="text-sm font-semibold text-slate-200 mb-1">{title}</p>
            <p className="text-xs text-slate-400">
              Select a studio preset below or upload a local PNG, JPG, or WebP image to isolate its subject.
            </p>
          </div>
        ) : (
          <div
            ref={imageFrameRef}
            onPointerDown={handleFramePointerDown}
            onPointerMove={handleFramePointerMove}
            onPointerUp={handleFramePointerUp}
            onPointerLeave={() => {
              handleFramePointerUp();
              setCursorPos(null);
            }}
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'center center',
            }}
            className={`relative inline-block max-h-[470px] rounded-xl overflow-hidden shadow-2xl border border-white/10 transition-transform duration-150 ${
              viewMode === 'split'
                ? 'cursor-ew-resize'
                : viewMode === 'brush'
                ? 'cursor-crosshair'
                : 'cursor-default'
            }`}
          >
            {/* Base Layer: Processed Cutout, Alpha Mask, or Composited Result */}
            <img
              src={
                viewMode === 'mask' && processed
                  ? processed.maskDataUrl
                  : resultDisplayUrl
              }
              alt={`${title} processed by NM BG Remover`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              draggable={false}
              className="block max-h-[470px] w-auto object-contain pointer-events-none select-none"
            />

            {/* Foreground Clipped Layer: Original Image for Split Comparison */}
            {viewMode === 'split' && (
              <>
                <div
                  style={{
                    clipPath: `inset(0 ${100 - splitPos}% 0 0)`,
                  }}
                  className="absolute inset-0 pointer-events-none"
                >
                  <img
                    src={originalSrc}
                    alt={`${title} original before NM BG Remover`}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="block w-full h-full object-contain select-none"
                  />
                </div>

                {/* Split Divider Line & Handle */}
                <div
                  style={{ left: `${splitPos}%` }}
                  className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-gradient-to-b from-[#3B82F6] via-white to-[#A855F7] pointer-events-none"
                >
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-gradient-to-br from-[#2563EB] to-[#7C3AED] p-0.5 shadow-lg">
                    <div className="w-full h-full rounded-full bg-[#090B14]/90 flex items-center justify-center text-white">
                      <MoveHorizontal className="w-4 h-4" />
                    </div>
                  </div>
                </div>

                {/* Unboxed Corner Captions */}
                <div className="absolute bottom-3 left-3.5 text-xs font-medium text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] pointer-events-none">
                  Original Source
                </div>
                <div className="absolute bottom-3 right-3.5 text-xs font-medium text-indigo-200 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)] pointer-events-none">
                  NM Isolated Cutout
                </div>
              </>
            )}

            {/* Brush Cursor Preview Circle */}
            {viewMode === 'brush' && cursorPos && imageFrameRef.current && (
              <div
                style={{
                  left: cursorPos.x,
                  top: cursorPos.y,
                  width: Math.max(12, brushRadiusPct * imageFrameRef.current.clientWidth * 2),
                  height: Math.max(12, brushRadiusPct * imageFrameRef.current.clientWidth * 2),
                }}
                className={`
                  pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2
                  ${brushMode === 'erase' ? 'border-rose-400 bg-rose-500/20' : 'border-blue-400 bg-blue-500/20'}
                `}
              />
            )}

            {/* Processing Shimmer Overlay */}
            {isProcessing && (
              <div className="absolute inset-0 bg-[#090B14]/65 backdrop-blur-xs flex flex-col items-center justify-center gap-2">
                <div className="w-8 h-8 rounded-full border-2 border-[#3B82F6] border-t-transparent animate-spin" />
                <span className="text-xs font-medium text-indigo-200">
                  NM AI Alpha Matting...
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Studio Stage Footer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 bg-[#0A0D18] border-t border-indigo-950/90 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-200">{title}</span>
          <span aria-hidden="true">·</span>
          <span>
            {viewMode === 'split'
              ? 'Drag the vertical slider left or right to inspect subject edge fidelity'
              : viewMode === 'brush'
              ? 'Click and drag directly on the subject to erase background or restore details'
              : viewMode === 'mask'
              ? 'Inspecting 8-bit grayscale alpha matte channel'
              : 'Viewing final composited cutout output'}
          </span>
        </div>

        {viewMode === 'split' && (
          <div className="flex items-center gap-2 font-mono tabular-nums text-slate-400">
            <button
              type="button"
              onClick={() => setSplitPos(0)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              0%
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => setSplitPos(50)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              50%
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => setSplitPos(100)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              100%
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
