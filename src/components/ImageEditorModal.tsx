import React, { useEffect, useState } from 'react';
import {
  X,
  ServerCrash,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  Sliders,
  Info,
} from 'lucide-react';
import {
  SelectedImageMeta,
  UploadConfig,
  formatFileSize,
} from '../config/uploadConfig';
import { StudioViewport, ViewportMode } from './StudioViewport';
import {
  BACKDROP_PRESETS,
  BackdropPreset,
  BrushStroke,
  ProcessedResult,
  ProcessingOptions,
  processImageBackground,
} from '../utils/bgRemover';

interface ImageEditorModalProps {
  image: SelectedImageMeta;
  config: UploadConfig;
  onClose: () => void;
  onReplaceClick: () => void;
}

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({
  image,
  config,
  onClose,
  onReplaceClick,
}) => {
  // Default to 'source-inspector' so we never pretend backend AI background removal is running automatically
  const [editorTab, setEditorTab] = useState<'source-inspector' | 'local-canvas-sandbox'>('source-inspector');
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [apiTriggerMessage, setApiTriggerMessage] = useState<string | null>(null);
  const [isCallingApi, setIsCallingApi] = useState<boolean>(false);
  const [apiCutoutDataUrl, setApiCutoutDataUrl] = useState<string | null>(null);

  const handleRunBackendAiRemoval = async () => {
    setIsCallingApi(true);
    setApiTriggerMessage(null);

    try {
      const payload = image.previewUrl.startsWith('data:')
        ? { imageBase64: image.previewUrl }
        : { imageUrl: image.previewUrl };

      const response = await fetch(config.apiEndpointPath, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        resultDataUrl?: string;
        error?: string;
      };

      if (response.ok && data.ok && data.resultDataUrl) {
        setApiCutoutDataUrl(data.resultDataUrl);
        setApiTriggerMessage('AI background removal completed via backend API.');
      } else {
        setApiTriggerMessage(
          data.error ||
            `Backend API (${config.apiEndpointPath}) returned HTTP ${response.status}. Configure REMOVE_BG_API_KEY in your environment secrets to enable live AI cutouts.`
        );
      }
    } catch {
      setApiTriggerMessage(
        `Could not reach ${config.apiEndpointPath}. Configure REMOVE_BG_API_KEY on your server or Cloudflare Pages deployment to enable live AI background removal.`
      );
    } finally {
      setIsCallingApi(false);
    }
  };

  // Existing local canvas studio state (preserved from Turn 1)
  const [options, setOptions] = useState<ProcessingOptions>({
    tolerance: 36,
    featherRadius: 2,
    decontaminate: 65,
    preserveInterior: true,
    addDropShadow: false,
  });
  const [activeBackdrop, setActiveBackdrop] = useState<BackdropPreset>(
    BACKDROP_PRESETS[0]
  );
  const [customColor, setCustomColor] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewportMode>('split');
  const [brushStrokes, setBrushStrokes] = useState<BrushStroke[]>([]);
  const [checkerboardLight, setCheckerboardLight] = useState<boolean>(true);
  const [processed, setProcessed] = useState<ProcessedResult | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  useEffect(() => {
    if (editorTab !== 'local-canvas-sandbox') return;
    let cancelled = false;
    setIsProcessing(true);

    processImageBackground(
      image.previewUrl,
      options,
      activeBackdrop,
      customColor,
      brushStrokes
    )
      .then((res) => {
        if (!cancelled) {
          setProcessed(res);
          setIsProcessing(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsProcessing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [editorTab, image.previewUrl, options, activeBackdrop, customColor, brushStrokes]);

  const handleDownloadSource = () => {
    const link = document.createElement('a');
    link.href = image.previewUrl;
    link.download = image.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-xs overflow-y-auto"
    >
      <div className="relative w-full max-w-5xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2
              id="editor-modal-title"
              className="text-base font-bold text-slate-900"
            >
              NM BG Remover — Image Editor & Pre-Processing Workspace
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {image.filename} · {image.width} × {image.height} px ·{' '}
              {formatFileSize(image.sizeBytes)}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Mode Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-lg">
              <button
                type="button"
                onClick={() => setEditorTab('source-inspector')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  editorTab === 'source-inspector'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Source Image Inspector
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('local-canvas-sandbox')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  editorTab === 'local-canvas-sandbox'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Local Chroma Sandbox (Non-AI)
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
              aria-label="Close editor"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Honest Backend API Integration Status Banner */}
        <div className="px-6 py-3 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-center gap-2">
            <ServerCrash className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Backend AI API Status:</strong> Real neural background removal requires connecting a backend segmentation API at{' '}
              <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">
                {config.apiEndpointPath}
              </code>
              . No simulated AI results are shown.
            </span>
          </div>
          <span className="font-mono text-[11px] text-amber-800">
            Client-Side Upload & Validation Ready
          </span>
        </div>

        {editorTab === 'source-inspector' ? (
          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Cols: Original Source Preview Canvas */}
            <div className="lg:col-span-8 flex flex-col bg-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-slate-200 text-xs text-slate-600">
                <span className="font-medium text-slate-800">
                  Original Unaltered Image Preview
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                    className="p-1.5 hover:bg-slate-100 rounded-md cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono tabular-nums w-11 text-center">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
                    className="p-1.5 hover:bg-slate-100 rounded-md cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="p-1.5 hover:bg-slate-100 rounded-md cursor-pointer"
                    title="Rotate 90°"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div
                className={`min-h-[380px] flex items-center justify-center p-6 overflow-hidden ${
                  apiCutoutDataUrl ? 'alpha-checkerboard-light' : ''
                }`}
              >
                <img
                  src={apiCutoutDataUrl || image.previewUrl}
                  alt={image.filename}
                  referrerPolicy="no-referrer"
                  style={{
                    transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  }}
                  className="max-h-[340px] w-auto object-contain rounded-lg shadow-md transition-transform duration-150"
                />
              </div>
            </div>

            {/* Right 4 Cols: Pre-flight Details & API Trigger Notice */}
            <div className="lg:col-span-4 space-y-5">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Validated Image Properties
                </h3>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Filename</dt>
                    <dd className="font-semibold text-slate-900 truncate max-w-[180px]">
                      {image.filename}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Resolution</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {image.width} × {image.height} px
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Aspect Ratio</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {(image.width / Math.max(1, image.height)).toFixed(2)} : 1
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">File Size</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatFileSize(image.sizeBytes)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500">MIME Format</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {image.mimeType}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={isCallingApi}
                  onClick={handleRunBackendAiRemoval}
                  className="w-full py-3 px-4 text-xs font-semibold text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] disabled:opacity-60 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  {isCallingApi
                    ? 'Calling Backend API...'
                    : 'Run AI Background Removal (Backend API)'}
                </button>

                {apiTriggerMessage && (
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-start gap-2">
                    <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>{apiTriggerMessage}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = apiCutoutDataUrl || image.previewUrl;
                    link.download = apiCutoutDataUrl
                      ? `nm-bg-remover-${image.filename.replace(/\.[^/.]+$/, '')}.png`
                      : image.filename;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {apiCutoutDataUrl
                      ? 'Download AI Cutout PNG'
                      : 'Download Validated Original'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplaceClick();
                  }}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-blue-700 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                >
                  Select a Different Image
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Existing Turn-1 Local Canvas Chroma Sandbox (Preserved 100%) */
          <div className="p-6 bg-[#090B14] text-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <StudioViewport
                originalSrc={image.previewUrl}
                title={image.filename}
                processed={processed}
                isProcessing={isProcessing}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                activeBackdrop={activeBackdrop}
                customColor={customColor}
                brushStrokes={brushStrokes}
                onAddBrushStroke={(s) => setBrushStrokes((prev) => [...prev, s])}
                onUndoBrushStroke={() =>
                  setBrushStrokes((prev) => prev.slice(0, -1))
                }
                onClearBrushStrokes={() => setBrushStrokes([])}
                checkerboardLight={checkerboardLight}
                onToggleCheckerboardLight={() =>
                  setCheckerboardLight((prev) => !prev)
                }
              />
            </div>
            <div className="lg:col-span-4 bg-[#0D1120] border border-indigo-950/90 rounded-2xl p-5 space-y-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                <Sliders className="w-4 h-4" />
                <span>Client-Side Canvas Chroma Utility (Non-AI)</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                This local browser canvas utility performs perimeter color-distance thresholding for solid studio backdrops. It does not use a server-side AI model.
              </p>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">Chroma Threshold</span>
                    <span className="font-mono tabular-nums text-indigo-300">
                      {options.tolerance}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="14"
                    max="82"
                    value={options.tolerance}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        tolerance: parseInt(e.target.value, 10),
                      }))
                    }
                    className="w-full accent-[#2563EB]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">Feather Radius</span>
                    <span className="font-mono tabular-nums text-indigo-300">
                      {options.featherRadius} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="6"
                    value={options.featherRadius}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        featherRadius: parseInt(e.target.value, 10),
                      }))
                    }
                    className="w-full accent-[#7C3AED]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2">
                {BACKDROP_PRESETS.slice(0, 6).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setCustomColor('');
                      setActiveBackdrop(preset);
                    }}
                    className={`p-2 rounded-lg border text-[11px] text-slate-200 cursor-pointer ${
                      activeBackdrop.id === preset.id
                        ? 'border-blue-500 bg-indigo-950/60'
                        : 'border-indigo-950'
                    }`}
                  >
                    {preset.label.replace('NM ', '')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
