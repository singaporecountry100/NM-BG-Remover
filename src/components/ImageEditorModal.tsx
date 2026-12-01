import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  CheckCircle2,
  ServerCrash,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  Undo2,
  Redo2,
  Download,
  Palette,
  Blend,
  Image as ImageIcon,
  Upload,
  Pipette,
  Search,
  Check,
  Sparkles,
  MoveHorizontal,
  AlertCircle,
  Loader2,
  Move,
} from 'lucide-react';
import {
  SelectedImageMeta,
  UploadConfig,
  formatFileSize,
} from '../config/uploadConfig';
import {
  BackgroundFitMode,
  BackgroundTabType,
  DEFAULT_BG_TRANSFORM,
  EditorBackgroundState,
  GALLERY_CATEGORIES,
  GRADIENT_PRESETS,
  GalleryCategory,
  PHOTO_GALLERY_ITEMS,
  SOLID_COLOR_PALETTE,
  compositeSubjectWithBackground,
  getGalleryPhotoThumbnailUrl,
} from '../utils/backgroundCompositor';

interface EyeDropperResult {
  sRGBHex: string;
}

interface EyeDropperConstructor {
  new (): {
    open: () => Promise<EyeDropperResult>;
  };
}

declare global {
  interface Window {
    EyeDropper?: EyeDropperConstructor;
  }
}

interface ImageEditorModalProps {
  image: SelectedImageMeta;
  config: UploadConfig;
  onClose: () => void;
  onReplaceClick: () => void;
  onUpdateImage?: (updated: SelectedImageMeta) => void;
}

const INITIAL_BG_STATE: EditorBackgroundState = {
  mode: 'transparent',
  solidColor: '#FFFFFF',
  gradient: GRADIENT_PRESETS[0],
  photoId: null,
  uploadedBgUrl: null,
  uploadedBgName: null,
  transform: { ...DEFAULT_BG_TRANSFORM },
};

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({
  image,
  config,
  onClose,
  onReplaceClick,
  onUpdateImage,
}) => {
  // Prevent background page scrolling while the editor modal is open without blocking modal touch scroll
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  // Active transparent PNG from Photoroom API
  const [cutoutPngUrl, setCutoutPngUrl] = useState<string | null>(
    image.processedPngUrl || null
  );
  const [isCallingApi, setIsCallingApi] = useState<boolean>(false);
  const [apiErrorMsg, setApiErrorMsg] = useState<string | null>(null);

  // Active Background Editor Tab
  const [activeTab, setActiveTab] = useState<BackgroundTabType>('color');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Scroll dedicated tab content back to top when switching between Color, Gradient, Photos, Upload tabs
  const handleSelectTab = (tabId: BackgroundTabType) => {
    setActiveTab(tabId);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  };

  // Undo / Redo History Stack for EditorBackgroundState
  const [history, setHistory] = useState<EditorBackgroundState[]>([
    INITIAL_BG_STATE,
  ]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const currentBgState = history[historyIndex] || INITIAL_BG_STATE;

  // Hex text input state
  const [hexInput, setHexInput] = useState<string>('#FFFFFF');

  // Photo Gallery search & category filter
  const [photoSearch, setPhotoSearch] = useState<string>('');
  const [photoCategory, setPhotoCategory] = useState<GalleryCategory>('All');

  // Custom Background Upload error
  const [bgUploadError, setBgUploadError] = useState<string | null>(null);
  const customBgInputRef = useRef<HTMLInputElement>(null);

  // Viewport Controls: Zoom, Before/After Preview Mode, Split Slider, Drag Repositioning
  const [canvasZoom, setCanvasZoom] = useState<number>(1);
  const [previewMode, setPreviewMode] = useState<'after' | 'split' | 'before'>(
    'after'
  );
  const [splitPos, setSplitPos] = useState<number>(50);
  const [isDraggingBg, setIsDraggingBg] = useState<boolean>(false);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);

  // Actual HTML5 Canvas Composited Data URLs (PNG and status)
  const [compositedPreviewUrl, setCompositedPreviewUrl] = useState<
    string | null
  >(null);
  const [isCompositing, setIsCompositing] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const eyeDropperSupported =
    typeof window !== 'undefined' && Boolean(window.EyeDropper);

  // Push new background state onto undo/redo history stack
  const pushBgState = useCallback(
    (
      updater:
        | EditorBackgroundState
        | ((prev: EditorBackgroundState) => EditorBackgroundState)
    ) => {
      setHistory((prevHistory) => {
        const current = prevHistory[historyIndex] || INITIAL_BG_STATE;
        const nextState =
          typeof updater === 'function' ? updater(current) : updater;
        const sliced = prevHistory.slice(0, historyIndex + 1);
        return [...sliced, nextState];
      });
      setHistoryIndex((prevIdx) => prevIdx + 1);
    },
    [historyIndex]
  );

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex((i) => i - 1);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex((i) => i + 1);
    }
  };

  const handleResetToTransparent = () => {
    setHexInput('#FFFFFF');
    pushBgState({
      ...INITIAL_BG_STATE,
      uploadedBgUrl: currentBgState.uploadedBgUrl,
      uploadedBgName: currentBgState.uploadedBgName,
    });
  };

  // Run Photoroom Sandbox API background removal via multipart/form-data (`image_file`)
  const handleRunPhotoroomApi = useCallback(async () => {
    if (isCallingApi) return;
    setIsCallingApi(true);
    setApiErrorMsg(null);

    try {
      const formData = new FormData();

      if (image.file) {
        formData.append('image_file', image.file, image.filename);
      } else {
        const fetched = await fetch(image.previewUrl);
        if (!fetched.ok) {
          throw new Error(
            `Could not read source image for upload (HTTP ${fetched.status}).`
          );
        }
        const blob = await fetched.blob();
        formData.append(
          'image_file',
          blob,
          image.filename || 'source-image.png'
        );
      }

      const response = await fetch(config.apiEndpointPath, {
        method: 'POST',
        body: formData,
      });

      const data = (await response.json()) as {
        ok?: boolean;
        resultDataUrl?: string;
        sizeBytes?: number;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.resultDataUrl) {
        setApiErrorMsg(
          data.error ||
            `Photoroom API returned HTTP ${response.status}. Check your API key and image file.`
        );
        return;
      }

      setCutoutPngUrl(data.resultDataUrl);
      if (onUpdateImage) {
        onUpdateImage({
          ...image,
          processedPngUrl: data.resultDataUrl,
          processedSizeBytes: data.sizeBytes,
        });
      }
    } catch (err) {
      setApiErrorMsg(
        err instanceof Error
          ? err.message
          : 'Network error while communicating with Photoroom Sandbox API.'
      );
    } finally {
      setIsCallingApi(false);
    }
  }, [config.apiEndpointPath, image, isCallingApi, onUpdateImage]);

  // Execute real HTML5 Canvas compositing whenever cutoutPngUrl or currentBgState changes
  useEffect(() => {
    if (!cutoutPngUrl) {
      setCompositedPreviewUrl(null);
      return;
    }

    let cancelled = false;
    setIsCompositing(true);

    compositeSubjectWithBackground(cutoutPngUrl, currentBgState, 'png', 0.96)
      .then((res) => {
        if (!cancelled) {
          setCompositedPreviewUrl(res.dataUrl);
          setIsCompositing(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCompositedPreviewUrl(cutoutPngUrl);
          setIsCompositing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cutoutPngUrl, currentBgState]);

  // Sync HEX input display when solidColor changes
  useEffect(() => {
    if (currentBgState.mode === 'color') {
      setHexInput(currentBgState.solidColor.toUpperCase());
    }
  }, [currentBgState.mode, currentBgState.solidColor]);

  // Pre-generate thumbnails for visible gallery items
  const filteredGalleryItems = useMemo(() => {
    const query = photoSearch.trim().toLowerCase();
    return PHOTO_GALLERY_ITEMS.filter((item) => {
      const matchesCat =
        photoCategory === 'All' || item.category === photoCategory;
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.keywords.some((k) => k.toLowerCase().includes(query));
      return matchesCat && matchesQuery;
    });
  }, [photoCategory, photoSearch]);

  const handleSelectSolidColor = (hex: string) => {
    const cleanHex = hex.toUpperCase();
    setHexInput(cleanHex);
    pushBgState((prev) => ({
      ...prev,
      mode: 'color',
      solidColor: cleanHex,
    }));
  };

  const handleHexInputChange = (val: string) => {
    const formatted = val.startsWith('#')
      ? val.toUpperCase()
      : `#${val.toUpperCase()}`;
    setHexInput(formatted);
    if (/^#[0-9A-F]{6}$/i.test(formatted)) {
      pushBgState((prev) => ({
        ...prev,
        mode: 'color',
        solidColor: formatted,
      }));
    }
  };

  const handleEyeDropperPick = async () => {
    if (!window.EyeDropper) return;
    try {
      const dropper = new window.EyeDropper();
      const result = await dropper.open();
      if (result?.sRGBHex) {
        handleSelectSolidColor(result.sRGBHex);
      }
    } catch {
      // User cancelled eyedropper
    }
  };

  const handleCustomBgFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBgUploadError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const lowerName = file.name.toLowerCase();
    const validExt = ['.jpg', '.jpeg', '.png', '.webp'].some((ext) =>
      lowerName.endsWith(ext)
    );

    if (!validTypes.includes(file.type.toLowerCase()) && !validExt) {
      setBgUploadError(
        `Unsupported background format "${file.name}". Please upload a JPG, PNG, or WEBP image.`
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        pushBgState((prev) => ({
          ...prev,
          mode: 'upload',
          uploadedBgUrl: reader.result as string,
          uploadedBgName: file.name,
          transform: { ...DEFAULT_BG_TRANSFORM },
        }));
      }
    };
    reader.onerror = () => {
      setBgUploadError('Could not read the selected background image file.');
    };
    reader.readAsDataURL(file);
  };

  // Pointer drag on canvas to reposition background photo or uploaded background
  const canRepositionBg =
    (currentBgState.mode === 'photo' || currentBgState.mode === 'upload') &&
    previewMode === 'after';

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canRepositionBg) return;
    setIsDraggingBg(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startOffsetX: currentBgState.transform.offsetX,
      startOffsetY: currentBgState.transform.offsetY,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingBg || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;
    const nextX = Math.max(
      -100,
      Math.min(100, Math.round(dragStartRef.current.startOffsetX + dx * 0.25))
    );
    const nextY = Math.max(
      -100,
      Math.min(100, Math.round(dragStartRef.current.startOffsetY + dy * 0.25))
    );

    setHistory((prev) => {
      const copy = [...prev];
      const current = copy[historyIndex] || INITIAL_BG_STATE;
      copy[historyIndex] = {
        ...current,
        transform: {
          ...current.transform,
          offsetX: nextX,
          offsetY: nextY,
        },
      };
      return copy;
    });
  };

  const handleCanvasPointerUp = () => {
    setIsDraggingBg(false);
    dragStartRef.current = null;
  };

  // Export Handlers (Using Real HTML5 Canvas Compositing)
  const baseSlug =
    image.filename
      .replace(/\.[^/.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'image';

  const triggerDownload = (dataUrl: string, downloadFilename: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = downloadFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 1. Download PNG with Transparency
  const handleDownloadTransparentPng = () => {
    if (!cutoutPngUrl) return;
    triggerDownload(cutoutPngUrl, `nm-bg-remover-${baseSlug}-transparent.png`);
  };

  // 2. Download JPG with Selected Background
  const handleDownloadJpgWithBackground = async () => {
    if (!cutoutPngUrl || isExporting) return;
    setIsExporting(true);
    try {
      const res = await compositeSubjectWithBackground(
        cutoutPngUrl,
        currentBgState,
        'jpeg',
        0.95
      );
      triggerDownload(res.dataUrl, `nm-bg-remover-${baseSlug}-edited.jpg`);
    } finally {
      setIsExporting(false);
    }
  };

  // 3. Download High-Quality Image (Full-Res Composited PNG)
  const handleDownloadHighQualityImage = async () => {
    if (!cutoutPngUrl || isExporting) return;
    setIsExporting(true);
    try {
      const res = await compositeSubjectWithBackground(
        cutoutPngUrl,
        currentBgState,
        'png',
        1.0
      );
      triggerDownload(res.dataUrl, `nm-bg-remover-${baseSlug}-hq.png`);
    } finally {
      setIsExporting(false);
    }
  };

  const displayImageUrl =
    previewMode === 'before'
      ? image.previewUrl
      : compositedPreviewUrl || cutoutPngUrl || image.previewUrl;

  const activeColorName =
    currentBgState.mode === 'color'
      ? SOLID_COLOR_PALETTE.find(
          (s) =>
            s.hex.toUpperCase() === currentBgState.solidColor.toUpperCase()
        )?.name || currentBgState.solidColor
      : 'Transparent';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bg-editor-modal-title"
      className="fixed inset-0 z-50 flex flex-col lg:items-center lg:justify-center bg-slate-950/75 backdrop-blur-xs p-0 lg:p-6 overflow-hidden"
    >
      {/* Dynamic Viewport Container:
          - Fullscreen 100dvh flex-col on mobile (< lg)
          - Centered 90dvh max-w-[1280px] studio card on desktop (lg+)
      */}
      <div className="relative w-full h-[100dvh] max-h-[100dvh] lg:h-[90dvh] lg:max-h-[900px] lg:max-w-[1280px] bg-white lg:border lg:border-slate-200 lg:rounded-2xl shadow-2xl overflow-hidden flex flex-col min-h-0">
        {/* 1. FIXED TOP EDITOR HEADER BAR (shrink-0, always accessible) */}
        <div className="safe-top-pad flex items-center justify-between gap-2 px-3 sm:px-5 py-2 sm:py-3 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="min-w-0 flex-1">
            <h2
              id="bg-editor-modal-title"
              className="text-xs sm:text-base font-bold text-slate-900 truncate"
            >
              NM BG Remover — Background Studio Editor
            </h2>
            <p className="text-[10px] sm:text-xs text-slate-500 truncate">
              {image.filename} · {image.width} × {image.height} px ·{' '}
              {formatFileSize(image.sizeBytes)}
            </p>
          </div>

          {/* Undo, Redo, Reset BG, Desktop Before/After, Close Button */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded-lg p-0.5 sm:p-1">
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyIndex <= 0}
                className="min-w-[34px] min-h-[34px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center text-slate-700 hover:text-blue-600 disabled:opacity-35 rounded-md transition-colors cursor-pointer"
                title="Undo background change"
                aria-label="Undo"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={historyIndex >= history.length - 1}
                className="min-w-[34px] min-h-[34px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center text-slate-700 hover:text-blue-600 disabled:opacity-35 rounded-md transition-colors cursor-pointer"
                title="Redo background change"
                aria-label="Redo"
              >
                <Redo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetToTransparent}
                disabled={currentBgState.mode === 'transparent'}
                className="min-h-[34px] sm:min-h-[36px] flex items-center gap-1 px-2 text-[11px] sm:text-xs font-semibold text-slate-700 hover:text-blue-600 disabled:opacity-40 rounded-md transition-colors cursor-pointer"
                title="Reset background to transparent"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset BG</span>
              </button>
            </div>

            {/* Desktop Before / Split / After Toggle */}
            <div className="hidden md:flex items-center gap-1 p-1 bg-slate-200/80 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setPreviewMode('before')}
                className={`min-h-[32px] px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  previewMode === 'before'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Before
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('split')}
                className={`min-h-[32px] px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  previewMode === 'split'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Split Compare
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('after')}
                className={`min-h-[32px] px-2.5 py-1 font-semibold rounded-md transition-colors cursor-pointer ${
                  previewMode === 'after'
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                After
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
              aria-label="Close Background Editor"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* API STATUS / ACTION BANNER IF NOT YET PROCESSED (shrink-0) */}
        {!cutoutPngUrl && (
          <div className="px-3 sm:px-6 py-2 bg-blue-50 border-b border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-950 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">
                <strong>Step 1:</strong> Remove background with Photoroom AI to composite backgrounds.
              </span>
            </div>
            <button
              type="button"
              disabled={isCallingApi}
              onClick={handleRunPhotoroomApi}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] disabled:opacity-60 rounded-lg shadow-xs cursor-pointer shrink-0"
            >
              {isCallingApi ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Removing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Remove Background Now</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* API ERROR BANNER (shrink-0) */}
        {apiErrorMsg && (
          <div
            role="alert"
            className="px-3 sm:px-6 py-2 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-2 text-xs text-rose-900 shrink-0"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="truncate">{apiErrorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setApiErrorMsg(null)}
              className="min-h-[32px] px-2 text-rose-600 hover:text-rose-900 font-semibold cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 2. MAIN WORKSPACE CONTAINER:
            - Constrained flex-1 min-h-0 flex-col on mobile (< lg) with overflow-hidden so the dedicated tab content scroll area below has a strict height constraint.
            - 12-column grid on desktop (lg+).
        */}
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden">
          {/* PREVIEW STAGE:
              - On mobile (< lg): Compact shrink-0 live preview strip so tabs and the full color palette are immediately visible right below.
              - On desktop (lg+): Left 7-column studio preview + desktop download bar.
          */}
          <div className="shrink-0 lg:shrink lg:col-span-7 lg:h-full lg:min-h-0 flex flex-col justify-between bg-slate-100 border-b lg:border-b-0 lg:border-r border-slate-200 px-3 py-2 sm:p-4 lg:p-5 lg:overflow-y-auto">
            {/* Viewport Sub-Toolbar: Status, Mobile Before/After Switcher & Zoom Controls */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 sm:pb-2.5 text-xs text-slate-600 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                {cutoutPngUrl ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 truncate text-[11px] sm:text-xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      {currentBgState.mode === 'transparent'
                        ? 'Transparent PNG'
                        : currentBgState.mode === 'color'
                        ? `Color (${currentBgState.solidColor})`
                        : currentBgState.mode === 'gradient'
                        ? `Gradient (${currentBgState.gradient.name})`
                        : currentBgState.mode === 'photo'
                        ? 'Gallery Photo BG'
                        : 'Custom Uploaded BG'}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-slate-500 truncate text-[11px] sm:text-xs">
                    <ServerCrash className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="truncate">Original Preview</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 ml-auto">
                {/* Mobile Before / Split / After Toggle */}
                <div className="flex md:hidden items-center gap-0.5 p-0.5 bg-slate-200/90 rounded-lg text-[10px]">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('before')}
                    className={`min-h-[28px] px-2 py-0.5 font-semibold rounded-md transition-colors cursor-pointer ${
                      previewMode === 'before'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Before
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('split')}
                    className={`min-h-[28px] px-2 py-0.5 font-semibold rounded-md transition-colors cursor-pointer ${
                      previewMode === 'split'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Split
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('after')}
                    className={`min-h-[28px] px-2 py-0.5 font-semibold rounded-md transition-colors cursor-pointer ${
                      previewMode === 'after'
                        ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    After
                  </button>
                </div>

                {/* Zoom & Fit to Canvas Controls */}
                <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded-lg px-1 py-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setCanvasZoom((z) =>
                        Math.max(0.5, Number((z - 0.25).toFixed(2)))
                      )
                    }
                    className="min-w-[28px] min-h-[28px] flex items-center justify-center text-slate-600 hover:text-blue-600 cursor-pointer"
                    title="Zoom Out"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono tabular-nums text-[10px] sm:text-[11px] font-semibold text-slate-800 w-9 text-center">
                    {Math.round(canvasZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCanvasZoom((z) =>
                        Math.min(2, Number((z + 0.25).toFixed(2)))
                      )
                    }
                    className="min-w-[28px] min-h-[28px] flex items-center justify-center text-slate-600 hover:text-blue-600 cursor-pointer"
                    title="Zoom In"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCanvasZoom(1)}
                    className="min-h-[28px] flex items-center gap-0.5 pl-1 pr-1 border-l border-slate-200 text-[10px] sm:text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                    title="Fit to Canvas (100%)"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Fit</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Canvas Stage: Compact 118px on mobile so tabs and color palette occupy the primary workspace; full flex-1 on desktop */}
            <div
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={handleCanvasPointerUp}
              className={`relative h-[118px] sm:h-[160px] lg:h-auto lg:flex-1 lg:min-h-[360px] rounded-xl sm:rounded-2xl border border-slate-300/90 overflow-hidden flex items-center justify-center p-1.5 sm:p-4 select-none alpha-checkerboard-light ${
                canRepositionBg ? 'cursor-move' : 'cursor-default'
              }`}
            >
              <div
                style={{
                  transform: `scale(${canvasZoom})`,
                  transformOrigin: 'center center',
                }}
                className="relative inline-block max-h-[104px] sm:max-h-[140px] lg:max-h-[360px] transition-transform duration-150"
              >
                <img
                  src={displayImageUrl}
                  alt={`Edited preview of ${image.filename}`}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="block max-h-[104px] sm:max-h-[140px] lg:max-h-[360px] w-auto object-contain rounded-lg shadow-md pointer-events-none"
                />

                {/* Split Before/After Overlay Curtain */}
                {previewMode === 'split' && (
                  <>
                    <div
                      style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                      className="absolute inset-0 pointer-events-none"
                    >
                      <img
                        src={image.previewUrl}
                        alt={`Original before of ${image.filename}`}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="block w-full h-full object-contain rounded-lg"
                      />
                    </div>
                    <div
                      style={{ left: `${splitPos}%` }}
                      className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-gradient-to-b from-[#2563EB] to-[#7C3AED] pointer-events-none"
                    >
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white flex items-center justify-center shadow-md">
                        <MoveHorizontal className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Loading Overlay */}
              {(isCallingApi || isCompositing) && (
                <div className="absolute inset-0 bg-white/75 backdrop-blur-xs flex flex-col items-center justify-center gap-1.5">
                  <Loader2 className="w-5 h-5 sm:w-7 sm:h-7 text-[#2563EB] animate-spin" />
                  <span className="text-[11px] sm:text-xs font-semibold text-slate-800 text-center px-3">
                    {isCallingApi
                      ? 'Removing background via Photoroom Sandbox API...'
                      : 'Compositing high-resolution canvas...'}
                  </span>
                </div>
              )}

              {/* Drag Hint when Photo or Uploaded Background is active */}
              {canRepositionBg && (
                <div className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] flex items-center gap-1 pointer-events-none">
                  <Move className="w-3 h-3" />
                  <span>Drag to reposition BG</span>
                </div>
              )}
            </div>

            {/* Split Slider Bar when in Split Compare mode */}
            {previewMode === 'split' && (
              <div className="pt-1.5 flex items-center gap-2.5 text-xs shrink-0">
                <span className="font-semibold text-slate-600">Before</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={splitPos}
                  onChange={(e) => setSplitPos(parseInt(e.target.value, 10))}
                  className="flex-1 accent-[#2563EB] cursor-pointer"
                />
                <span className="font-semibold text-purple-700">After</span>
              </div>
            )}

            {/* DESKTOP EXPORT BAR (Visible on lg+ inside left column; unchanged desktop layout) */}
            <div className="hidden lg:block pt-4 mt-4 border-t border-slate-200 space-y-2.5 shrink-0">
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={!cutoutPngUrl || isExporting}
                  onClick={handleDownloadTransparentPng}
                  className="min-h-[42px] flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-45 rounded-xl shadow-2xs transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Download Transparent PNG</span>
                </button>

                <button
                  type="button"
                  disabled={!cutoutPngUrl || isExporting}
                  onClick={handleDownloadJpgWithBackground}
                  className="min-h-[42px] flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-45 rounded-xl shadow-2xs transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span>Download JPG with BG</span>
                </button>

                <button
                  type="button"
                  disabled={!cutoutPngUrl || isExporting}
                  onClick={handleDownloadHighQualityImage}
                  className="min-h-[42px] flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] disabled:opacity-45 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Download High-Quality PNG</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  Exports use real HTML5 Canvas pixel compositing at full resolution ({image.width} × {image.height} px).
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReplaceClick();
                  }}
                  className="font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Upload Another Image
                </button>
              </div>
            </div>
          </div>

          {/* BACKGROUND EDITOR PANEL (Right 5 columns on desktop, primary flex-1 min-h-0 flex-col workspace on mobile)
              Structured as a strict 3-part flex column:
              1. Pinned Top Tabs Bar (shrink-0, always accessible)
              2. Dedicated Scrollable Content Area (flex-1 min-h-0 overflow-y-auto editor-scroll-touch)
              3. Separate Bottom Download Action Bar on Mobile (shrink-0 lg:hidden, never covers palette)
          */}
          <div className="flex-1 min-h-0 lg:col-span-5 lg:h-full flex flex-col bg-white overflow-hidden">
            {/* PART 1: PINNED TOP BACKGROUND TABS BAR (shrink-0 — Color, Gradient, Photos, Upload always accessible) */}
            <div className="shrink-0 px-3 pt-2.5 pb-2 sm:px-5 sm:pt-4 sm:pb-3 bg-white border-b border-slate-200">
              <div
                role="tablist"
                aria-label="Background Options"
                className="grid grid-cols-4 gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl"
              >
                {(
                  [
                    { id: 'color', label: 'Color', icon: Palette },
                    { id: 'gradient', label: 'Gradient', icon: Blend },
                    { id: 'photos', label: 'Photos', icon: ImageIcon },
                    { id: 'upload', label: 'Upload', icon: Upload },
                  ] as {
                    id: BackgroundTabType;
                    label: string;
                    icon: React.FC<{ className?: string }>;
                  }[]
                ).map((tab) => {
                  const IconComp = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectTab(tab.id)}
                      className={`min-h-[42px] flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <IconComp className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PART 2: DEDICATED SCROLLABLE CONTENT AREA (flex-1 min-h-0 overflow-y-auto editor-scroll-touch)
                All color swatches and tab options live directly inside this constrained, touch-scrollable container.
            */}
            <div
              ref={scrollContainerRef}
              data-testid="editor-scrollable-content"
              style={{ WebkitOverflowScrolling: 'touch' }}
              className="flex-1 min-h-0 overflow-y-auto editor-scroll-touch px-3 py-3 sm:px-5 sm:py-4"
            >
              {/* TAB 1: SOLID COLOR PALETTE (Directly below the tabs! All 56+ colors >= 44px touch targets) */}
              {activeTab === 'color' && (
                <div className="flex flex-col space-y-4 pb-4">
                  {/* Complete Color Swatch Grid Placed Directly Below Tabs */}
                  <div className="shrink-0 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900">
                        Studio Color Palette ({SOLID_COLOR_PALETTE.length} Colors)
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 font-medium truncate max-w-[130px]">
                          {activeColorName}
                        </span>
                        <button
                          type="button"
                          onClick={handleResetToTransparent}
                          className={`min-h-[32px] px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer ${
                            currentBgState.mode === 'transparent'
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-300 bg-white text-slate-700 hover:border-blue-400'
                          }`}
                        >
                          Transparent
                        </button>
                      </div>
                    </div>

                    {/* 6 columns on mobile -> every swatch is >= 46px x 48px touch size */}
                    <div
                      data-testid="color-swatch-grid"
                      className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-7 xl:grid-cols-8 gap-2"
                    >
                      {/* Transparent Checkerboard Swatch (>= 44px touch target) */}
                      <button
                        type="button"
                        onClick={handleResetToTransparent}
                        title="Transparent Background"
                        aria-label="Transparent Background"
                        className={`min-h-[46px] min-w-[44px] h-12 w-full rounded-xl border alpha-checkerboard-light flex items-center justify-center transition-transform active:scale-95 hover:scale-105 cursor-pointer ${
                          currentBgState.mode === 'transparent'
                            ? 'ring-2 ring-blue-600 border-blue-600'
                            : 'border-slate-300'
                        }`}
                      >
                        {currentBgState.mode === 'transparent' && (
                          <Check className="w-4 h-4 text-blue-700" />
                        )}
                      </button>

                      {SOLID_COLOR_PALETTE.map((swatch) => {
                        const isSelected =
                          currentBgState.mode === 'color' &&
                          currentBgState.solidColor.toUpperCase() ===
                            swatch.hex.toUpperCase();
                        const isLight =
                          swatch.family === 'White' ||
                          swatch.family === 'Yellow' ||
                          swatch.family === 'Beige' ||
                          swatch.hex === '#FAF8F5' ||
                          swatch.hex === '#F1F5F9' ||
                          swatch.hex === '#E2E8F0';

                        return (
                          <button
                            key={swatch.hex}
                            type="button"
                            onClick={() => handleSelectSolidColor(swatch.hex)}
                            title={`${swatch.name} (${swatch.hex})`}
                            aria-label={`${swatch.name} ${swatch.hex}`}
                            style={{ backgroundColor: swatch.hex }}
                            className={`min-h-[46px] min-w-[44px] h-12 w-full rounded-xl border flex items-center justify-center transition-transform active:scale-95 hover:scale-105 cursor-pointer ${
                              isSelected
                                ? 'ring-2 ring-blue-600 border-blue-600'
                                : 'border-slate-300/80'
                            }`}
                          >
                            {isSelected && (
                              <Check
                                className={`w-4 h-4 ${
                                  isLight ? 'text-slate-900' : 'text-white'
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Color Picker, HEX Input, Eyedropper & Reset to Transparent Card */}
                  <div className="shrink-0 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        Custom Color & HEX Value
                      </span>
                      <button
                        type="button"
                        onClick={handleResetToTransparent}
                        className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          currentBgState.mode === 'transparent'
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-blue-400'
                        }`}
                      >
                        Reset to Transparent
                      </button>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      {/* Native Color Picker Swatch (>= 44px touch target) */}
                      <label
                        className="relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-slate-300 shadow-2xs overflow-hidden shrink-0 cursor-pointer flex items-center justify-center"
                        style={{
                          backgroundColor:
                            currentBgState.mode === 'color'
                              ? currentBgState.solidColor
                              : '#FFFFFF',
                        }}
                        title="Open custom color picker"
                      >
                        <input
                          type="color"
                          value={
                            /^#[0-9A-F]{6}$/i.test(hexInput)
                              ? hexInput
                              : '#FFFFFF'
                          }
                          onChange={(e) =>
                            handleSelectSolidColor(e.target.value)
                          }
                          className="sr-only"
                        />
                      </label>

                      {/* HEX Input Field */}
                      <div className="flex-1 min-w-[110px]">
                        <input
                          type="text"
                          value={hexInput}
                          maxLength={7}
                          onChange={(e) => handleHexInputChange(e.target.value)}
                          placeholder="#FFFFFF"
                          aria-label="HEX color code"
                          className="w-full min-h-[44px] px-3 py-2 text-xs font-mono uppercase text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                        />
                      </div>

                      {/* Browser Eyedropper Button */}
                      <button
                        type="button"
                        onClick={handleEyeDropperPick}
                        disabled={!eyeDropperSupported}
                        title={
                          eyeDropperSupported
                            ? 'Sample a color from your screen'
                            : 'EyeDropper API is not supported in this browser'
                        }
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 disabled:opacity-45 rounded-xl transition-colors cursor-pointer shrink-0"
                      >
                        <Pipette className="w-3.5 h-3.5 text-purple-600" />
                        <span>Eyedropper</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: GRADIENT BACKGROUNDS (Presets, 2 or 3 Colors, Linear/Radial, Angle 0-360) */}
              {activeTab === 'gradient' && (
                <div className="flex flex-col space-y-4 pb-4">
                  <div className="shrink-0 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        Gradient Style & Color Stops
                      </span>
                      <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-lg text-xs">
                        {(['linear', 'radial'] as const).map((style) => (
                          <button
                            key={style}
                            type="button"
                            onClick={() =>
                              pushBgState((prev) => ({
                                ...prev,
                                mode: 'gradient',
                                gradient: {
                                  ...prev.gradient,
                                  style,
                                },
                              }))
                            }
                            className={`min-h-[36px] px-3 py-1 rounded-md font-semibold capitalize transition-colors cursor-pointer ${
                              currentBgState.gradient.style === style
                                ? 'bg-white text-slate-900 shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {style}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2 or 3 Color Stop Pickers */}
                    <div className="flex flex-wrap items-center gap-2">
                      {currentBgState.gradient.colors.map((col, idx) => (
                        <label
                          key={idx}
                          className="min-h-[44px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs cursor-pointer"
                        >
                          <span
                            className="w-5 h-5 rounded-md border border-slate-300 shrink-0"
                            style={{ backgroundColor: col }}
                          />
                          <input
                            type="color"
                            value={col}
                            onChange={(e) => {
                              const updatedColors = [
                                ...currentBgState.gradient.colors,
                              ];
                              updatedColors[idx] =
                                e.target.value.toUpperCase();
                              pushBgState((prev) => ({
                                ...prev,
                                mode: 'gradient',
                                gradient: {
                                  ...prev.gradient,
                                  id: 'custom-gradient',
                                  name: 'Custom Gradient',
                                  colors: updatedColors,
                                },
                              }));
                            }}
                            className="sr-only"
                          />
                          <span className="font-mono text-[11px] text-slate-700">
                            Stop {idx + 1}
                          </span>
                        </label>
                      ))}

                      {currentBgState.gradient.colors.length < 3 ? (
                        <button
                          type="button"
                          onClick={() =>
                            pushBgState((prev) => ({
                              ...prev,
                              mode: 'gradient',
                              gradient: {
                                ...prev.gradient,
                                colors: [...prev.gradient.colors, '#7C3AED'],
                              },
                            }))
                          }
                          className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl cursor-pointer"
                        >
                          + Add 3rd Color
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            pushBgState((prev) => ({
                              ...prev,
                              mode: 'gradient',
                              gradient: {
                                ...prev.gradient,
                                colors: prev.gradient.colors.slice(0, 2),
                              },
                            }))
                          }
                          className="min-h-[44px] px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-200/70 hover:bg-slate-200 rounded-xl cursor-pointer"
                        >
                          Use 2 Colors
                        </button>
                      )}
                    </div>

                    {/* Gradient Angle Slider (for Linear style) */}
                    {currentBgState.gradient.style === 'linear' && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600 font-medium">
                            Gradient Angle
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-blue-700">
                            {currentBgState.gradient.angle}°
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="360"
                          step="5"
                          value={currentBgState.gradient.angle}
                          onChange={(e) => {
                            const angle = parseInt(e.target.value, 10);
                            pushBgState((prev) => ({
                              ...prev,
                              mode: 'gradient',
                              gradient: {
                                ...prev.gradient,
                                angle,
                              },
                            }));
                          }}
                          className="w-full h-6 accent-[#2563EB] cursor-pointer"
                        />
                      </div>
                    )}
                  </div>

                  {/* Preset Gradients Grid */}
                  <div className="shrink-0 space-y-2">
                    <span className="block text-xs font-bold text-slate-800">
                      Curated Studio Gradients ({GRADIENT_PRESETS.length})
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {GRADIENT_PRESETS.map((preset) => {
                        const isSelected =
                          currentBgState.mode === 'gradient' &&
                          currentBgState.gradient.id === preset.id;
                        const cssGrad =
                          preset.style === 'radial'
                            ? `radial-gradient(circle, ${preset.colors.join(', ')})`
                            : `linear-gradient(${preset.angle}deg, ${preset.colors.join(', ')})`;

                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              pushBgState((prev) => ({
                                ...prev,
                                mode: 'gradient',
                                gradient: { ...preset },
                              }))
                            }
                            className={`min-h-[68px] group flex flex-col items-center gap-1.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'border-blue-600 ring-2 ring-blue-500/20 bg-blue-50/30'
                                : 'border-slate-200 hover:border-blue-300 bg-white'
                            }`}
                          >
                            <div
                              style={{ background: cssGrad }}
                              className="w-full h-11 rounded-lg border border-black/10 flex items-center justify-center"
                            >
                              {isSelected && (
                                <Check className="w-4 h-4 text-white drop-shadow" />
                              )}
                            </div>
                            <span className="text-[11px] font-semibold text-slate-700 truncate w-full text-center">
                              {preset.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: BACKGROUND PHOTO GALLERY (12 Categories + Search + Transform Controls) */}
              {activeTab === 'photos' && (
                <div className="flex flex-col space-y-3.5 pb-4">
                  {/* Search Input */}
                  <div className="shrink-0 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={photoSearch}
                      onChange={(e) => setPhotoSearch(e.target.value)}
                      placeholder="Search Nature, Studio, Office, Luxury, Passport..."
                      className="w-full min-h-[42px] pl-9 pr-3 py-2 text-xs text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  {/* 12 Category Buttons */}
                  <div className="shrink-0 flex items-center gap-1.5 overflow-x-auto pb-1.5">
                    {GALLERY_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPhotoCategory(cat)}
                        className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          photoCategory === cat
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Photo Thumbnail Grid */}
                  <div className="shrink-0 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {filteredGalleryItems.map((item) => {
                      const thumbUrl = getGalleryPhotoThumbnailUrl(item);
                      const isSelected =
                        currentBgState.mode === 'photo' &&
                        currentBgState.photoId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            pushBgState((prev) => ({
                              ...prev,
                              mode: 'photo',
                              photoId: item.id,
                            }))
                          }
                          className={`group flex flex-col text-left rounded-xl overflow-hidden border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-blue-600 ring-2 ring-blue-500/25 bg-blue-50/20'
                              : 'border-slate-200 hover:border-blue-300 bg-white'
                          }`}
                        >
                          <div className="relative h-20 w-full bg-slate-100 overflow-hidden">
                            <img
                              src={thumbUrl}
                              alt={item.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-150"
                            />
                            {isSelected && (
                              <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow">
                                <Check className="w-3 h-3" />
                              </div>
                            )}
                          </div>
                          <div className="p-2">
                            <p className="text-[11px] font-bold text-slate-800 truncate">
                              {item.title}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate">
                              {item.category}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Transform Controls when a Gallery Photo is active */}
                  {currentBgState.mode === 'photo' && (
                    <div className="shrink-0 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          Background Position & Scale
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            pushBgState((prev) => ({
                              ...prev,
                              transform: { ...DEFAULT_BG_TRANSFORM },
                            }))
                          }
                          className="min-h-[34px] px-2 text-blue-600 hover:underline font-semibold cursor-pointer"
                        >
                          Reset Position
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] text-slate-500">
                            Zoom ({Math.round(currentBgState.transform.scale * 100)}%)
                          </label>
                          <input
                            type="range"
                            min="0.5"
                            max="2.2"
                            step="0.05"
                            value={currentBgState.transform.scale}
                            onChange={(e) =>
                              pushBgState((prev) => ({
                                ...prev,
                                transform: {
                                  ...prev.transform,
                                  scale: parseFloat(e.target.value),
                                },
                              }))
                            }
                            className="w-full h-6 accent-[#2563EB]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500">
                            Pan X ({currentBgState.transform.offsetX}%)
                          </label>
                          <input
                            type="range"
                            min="-80"
                            max="80"
                            step="2"
                            value={currentBgState.transform.offsetX}
                            onChange={(e) =>
                              pushBgState((prev) => ({
                                ...prev,
                                transform: {
                                  ...prev.transform,
                                  offsetX: parseInt(e.target.value, 10),
                                },
                              }))
                            }
                            className="w-full h-6 accent-[#2563EB]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500">
                            Pan Y ({currentBgState.transform.offsetY}%)
                          </label>
                          <input
                            type="range"
                            min="-80"
                            max="80"
                            step="2"
                            value={currentBgState.transform.offsetY}
                            onChange={(e) =>
                              pushBgState((prev) => ({
                                ...prev,
                                transform: {
                                  ...prev.transform,
                                  offsetY: parseInt(e.target.value, 10),
                                },
                              }))
                            }
                            className="w-full h-6 accent-[#2563EB]"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: UPLOAD CUSTOM BACKGROUND (JPG, PNG, WEBP + Position, Zoom & Fit Controls) */}
              {activeTab === 'upload' && (
                <div className="flex flex-col space-y-4 pb-4">
                  <input
                    ref={customBgInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleCustomBgFileUpload}
                    className="hidden"
                  />

                  {bgUploadError && (
                    <div className="shrink-0 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                      {bgUploadError}
                    </div>
                  )}

                  <div className="shrink-0 p-5 rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/30 text-center space-y-3">
                    <div className="w-11 h-11 mx-auto rounded-xl bg-white border border-blue-200 text-blue-600 flex items-center justify-center shadow-2xs">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">
                        Upload Custom Background Image
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Supports JPG, PNG, and WEBP backgrounds
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => customBgInputRef.current?.click()}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl shadow-xs cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Select Background Image</span>
                    </button>
                  </div>

                  {/* Uploaded Custom Background Controls (Fit, Zoom, Pan X/Y) */}
                  {currentBgState.uploadedBgUrl && (
                    <div className="shrink-0 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={currentBgState.uploadedBgUrl}
                            alt="Uploaded background thumbnail"
                            className="w-10 h-10 rounded-lg object-cover border border-slate-300 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              {currentBgState.uploadedBgName ||
                                'Custom Background'}
                            </p>
                            <p className="text-[11px] text-emerald-700">
                              Active behind subject
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            pushBgState((prev) => ({
                              ...prev,
                              mode: 'upload',
                              transform: { ...DEFAULT_BG_TRANSFORM },
                            }))
                          }
                          className="min-h-[36px] px-2 text-blue-600 hover:underline font-semibold shrink-0 cursor-pointer"
                        >
                          Reset Fit
                        </button>
                      </div>

                      {/* Fit Mode Selector (Cover / Contain / Stretch) */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-700">
                          Background Fit Mode
                        </span>
                        <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-lg">
                          {(
                            [
                              { id: 'cover', label: 'Cover' },
                              { id: 'contain', label: 'Contain' },
                              { id: 'stretch', label: 'Fill' },
                            ] as { id: BackgroundFitMode; label: string }[]
                          ).map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() =>
                                pushBgState((prev) => ({
                                  ...prev,
                                  mode: 'upload',
                                  transform: {
                                    ...prev.transform,
                                    fit: m.id,
                                  },
                                }))
                              }
                              className={`min-h-[34px] px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                                currentBgState.transform.fit === m.id
                                  ? 'bg-white text-slate-900 shadow-2xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Scale, Horizontal X, Vertical Y Sliders */}
                      <div className="space-y-2.5">
                        <div>
                          <div className="flex justify-between text-[11px] mb-0.5">
                            <span className="text-slate-600">
                              Background Scale / Zoom
                            </span>
                            <span className="font-mono tabular-nums font-semibold text-slate-900">
                              {Math.round(currentBgState.transform.scale * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0.5"
                            max="2.5"
                            step="0.05"
                            value={currentBgState.transform.scale}
                            onChange={(e) =>
                              pushBgState((prev) => ({
                                ...prev,
                                mode: 'upload',
                                transform: {
                                  ...prev.transform,
                                  scale: parseFloat(e.target.value),
                                },
                              }))
                            }
                            className="w-full h-6 accent-[#2563EB]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <div className="flex justify-between text-[11px] mb-0.5">
                              <span className="text-slate-600">
                                Horizontal X
                              </span>
                              <span className="font-mono tabular-nums">
                                {currentBgState.transform.offsetX}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="-100"
                              max="100"
                              step="2"
                              value={currentBgState.transform.offsetX}
                              onChange={(e) =>
                                pushBgState((prev) => ({
                                  ...prev,
                                  mode: 'upload',
                                  transform: {
                                    ...prev.transform,
                                    offsetX: parseInt(e.target.value, 10),
                                  },
                                }))
                              }
                              className="w-full h-6 accent-[#2563EB]"
                            />
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px] mb-0.5">
                              <span className="text-slate-600">Vertical Y</span>
                              <span className="font-mono tabular-nums">
                                {currentBgState.transform.offsetY}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min="-100"
                              max="100"
                              step="2"
                              value={currentBgState.transform.offsetY}
                              onChange={(e) =>
                                pushBgState((prev) => ({
                                  ...prev,
                                  mode: 'upload',
                                  transform: {
                                    ...prev.transform,
                                    offsetY: parseInt(e.target.value, 10),
                                  },
                                }))
                              }
                              className="w-full h-6 accent-[#7C3AED]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* PART 3: SEPARATE BOTTOM DOWNLOAD ACTION AREA ON MOBILE (< lg, shrink-0)
                Sits cleanly outside and below the scrollable content area so it never covers or clips the color palette.
            */}
            <div
              data-testid="mobile-bottom-download-bar"
              className="shrink-0 lg:hidden border-t border-slate-200 bg-slate-50 px-3 pt-2 safe-bottom-pad space-y-1.5"
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                <button
                  type="button"
                  disabled={!cutoutPngUrl || isExporting}
                  onClick={handleDownloadTransparentPng}
                  className="min-h-[42px] flex items-center justify-center gap-1.5 py-2 px-2.5 text-[11px] sm:text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 disabled:opacity-45 rounded-xl transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">Transparent PNG</span>
                </button>

                <button
                  type="button"
                  disabled={!cutoutPngUrl || isExporting}
                  onClick={handleDownloadJpgWithBackground}
                  className="min-h-[42px] flex items-center justify-center gap-1.5 py-2 px-2.5 text-[11px] sm:text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 disabled:opacity-45 rounded-xl transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span className="truncate">JPG with BG</span>
                </button>

                <button
                  type="button"
                  disabled={!cutoutPngUrl || isExporting}
                  onClick={handleDownloadHighQualityImage}
                  className="col-span-2 sm:col-span-1 min-h-[42px] flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] disabled:opacity-45 rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Download High-Quality PNG</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
