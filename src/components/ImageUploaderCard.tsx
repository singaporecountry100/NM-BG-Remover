import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Upload,
  ClipboardPaste,
  Link2,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  Trash2,
  SlidersHorizontal,
  CheckCircle2,
  Sparkles,
  Download,
  Loader2,
  X,
} from 'lucide-react';
import {
  SelectedImageMeta,
  UploadConfig,
  formatFileSize,
} from '../config/uploadConfig';

interface ImageUploaderCardProps {
  config: UploadConfig;
  onChangeMaxSizeMB: (newMaxMB: number) => void;
  selectedImage: SelectedImageMeta | null;
  onSelectImage: (image: SelectedImageMeta | null) => void;
  onEditImage: (image: SelectedImageMeta) => void;
}

export const ImageUploaderCard: React.FC<ImageUploaderCardProps> = ({
  config,
  onChangeMaxSizeMB,
  selectedImage,
  onSelectImage,
  onEditImage,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [previewTab, setPreviewTab] = useState<'original' | 'processed'>('original');
  const [showConfigPopover, setShowConfigPopover] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync active preview tab when processedPngUrl arrives or resets
  useEffect(() => {
    if (selectedImage?.processedPngUrl) {
      setPreviewTab('processed');
    } else {
      setPreviewTab('original');
    }
  }, [selectedImage?.id, selectedImage?.processedPngUrl]);

  const validateAndLoadFile = useCallback(
    (file: File, sourceType: 'file' | 'drop' | 'paste') => {
      setErrorMsg(null);
      setStatusNotice(null);

      // 1. Validate MIME type & extension
      const lowerName = file.name.toLowerCase();
      const hasValidExt = config.allowedExtensions.some((ext) =>
        lowerName.endsWith(ext)
      );
      const hasValidMime = config.allowedMimeTypes.includes(
        file.type.toLowerCase()
      );

      if (!hasValidMime && !hasValidExt) {
        setErrorMsg(
          `Unsupported file format "${file.name || file.type || 'Unknown'}". Please select a valid ${config.supportedFormatsLabel} image.`
        );
        return;
      }

      // 2. Validate file size against configurable maximum
      if (file.size > config.maxFileSizeBytes) {
        setErrorMsg(
          `File "${file.name}" (${formatFileSize(file.size)}) exceeds the maximum allowed size of ${config.maxFileSizeMB} MB. Please choose a smaller image or adjust the size limit.`
        );
        return;
      }

      if (file.size === 0) {
        setErrorMsg(
          `The selected file "${file.name}" is empty (0 bytes). Please choose a valid image file.`
        );
        return;
      }

      // 3. Read file & decode image dimensions
      setIsLoadingImage(true);
      const reader = new FileReader();

      reader.onerror = () => {
        setIsLoadingImage(false);
        setErrorMsg(
          `Could not read "${file.name}". Please ensure the file is not corrupted and try again.`
        );
      };

      reader.onload = () => {
        const dataUrl = reader.result as string;
        const img = new Image();

        img.onload = () => {
          setIsLoadingImage(false);
          onSelectImage({
            id: `img-${Date.now()}`,
            file,
            filename: file.name || `pasted-image-${Date.now()}.png`,
            previewUrl: dataUrl,
            width: img.naturalWidth,
            height: img.naturalHeight,
            sizeBytes: file.size,
            mimeType:
              file.type ||
              (lowerName.endsWith('.webp')
                ? 'image/webp'
                : lowerName.endsWith('.png')
                ? 'image/png'
                : 'image/jpeg'),
            sourceType,
            selectedAt: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
          });
        };

        img.onerror = () => {
          setIsLoadingImage(false);
          setErrorMsg(
            `Unable to decode image data from "${file.name}". The file may be damaged or is not a valid ${config.supportedFormatsLabel} image.`
          );
        };

        img.src = dataUrl;
      };

      reader.readAsDataURL(file);
    },
    [config, onSelectImage]
  );

  // Listen for global keyboard paste (Ctrl+V / Cmd+V)
  useEffect(() => {
    const handleWindowPaste = (e: ClipboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            const ext = item.type.split('/')[1] || 'png';
            const namedFile = new File(
              [blob],
              `clipboard-image-${Date.now()}.${ext}`,
              { type: item.type }
            );
            validateAndLoadFile(namedFile, 'paste');
            return;
          }
        }
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [validateAndLoadFile]);

  const handlePasteButtonClick = async () => {
    setErrorMsg(null);
    setStatusNotice(null);

    if (!navigator.clipboard || !navigator.clipboard.read) {
      setStatusNotice(
        'Press Ctrl+V (or ⌘+V on Mac) anywhere on this page to paste an image directly from your clipboard.'
      );
      return;
    }

    try {
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        const imageType = item.types.find((t) => t.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          const ext = imageType.split('/')[1] || 'png';
          const file = new File([blob], `pasted-image-${Date.now()}.${ext}`, {
            type: imageType,
          });
          validateAndLoadFile(file, 'paste');
          return;
        }
      }
      setErrorMsg(
        'No image found in your clipboard. Copy an image first or press Ctrl+V / ⌘+V to paste.'
      );
    } catch {
      setStatusNotice(
        'Browser clipboard permission prompt was blocked. Press Ctrl+V (or ⌘+V on Mac) anywhere on this page to paste your copied image.'
      );
    }
  };

  const handleLoadImageUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusNotice(null);

    const trimmed = imageUrlInput.trim();
    if (!trimmed) {
      setErrorMsg('Please enter an image URL to load.');
      return;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(trimmed, window.location.origin);
    } catch {
      setErrorMsg(
        'Invalid URL format. Please enter a complete URL starting with https:// or a valid local asset path.'
      );
      return;
    }

    setIsLoadingImage(true);
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      setIsLoadingImage(false);
      const pathSegments = parsedUrl.pathname.split('/').filter(Boolean);
      const rawFilename =
        pathSegments[pathSegments.length - 1] || 'remote-image.jpg';

      onSelectImage({
        id: `url-${Date.now()}`,
        filename: rawFilename,
        previewUrl: trimmed,
        width: img.naturalWidth,
        height: img.naturalHeight,
        sizeBytes: 0,
        mimeType: rawFilename.toLowerCase().endsWith('.png')
          ? 'image/png'
          : rawFilename.toLowerCase().endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg',
        sourceType: 'url',
        selectedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      setShowUrlInput(false);
      setImageUrlInput('');
    };

    img.onerror = () => {
      setIsLoadingImage(false);
      setErrorMsg(
        'Could not load image from the provided URL. Verify that the link points directly to a public JPG, JPEG, PNG, or WebP file.'
      );
    };

    img.src = trimmed;
  };

  const handleRunPhotoroomRemoval = async () => {
    if (!selectedImage || isRemovingBg) return;
    setIsRemovingBg(true);
    setErrorMsg(null);
    setStatusNotice(null);

    try {
      const formData = new FormData();

      if (selectedImage.file) {
        formData.append(
          'image_file',
          selectedImage.file,
          selectedImage.filename
        );
      } else {
        const srcRes = await fetch(selectedImage.previewUrl);
        if (!srcRes.ok) {
          throw new Error(
            `Could not load source image data for upload (HTTP ${srcRes.status}).`
          );
        }
        const blob = await srcRes.blob();
        formData.append(
          'image_file',
          blob,
          selectedImage.filename || 'upload.png'
        );
      }

      const res = await fetch(config.apiEndpointPath, {
        method: 'POST',
        body: formData,
      });

      const data = (await res.json()) as {
        ok?: boolean;
        resultDataUrl?: string;
        sizeBytes?: number;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.resultDataUrl) {
        setErrorMsg(
          data.error ||
            `Background removal API returned HTTP ${res.status}. Please verify your Photoroom Sandbox API key and upstream URL.`
        );
        return;
      }

      const updatedImage: SelectedImageMeta = {
        ...selectedImage,
        processedPngUrl: data.resultDataUrl,
        processedSizeBytes: data.sizeBytes,
      };
      onSelectImage(updatedImage);
      setPreviewTab('processed');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Network error contacting ${config.apiEndpointPath}: ${err.message}`
          : `Failed to reach backend API at ${config.apiEndpointPath}.`
      );
    } finally {
      setIsRemovingBg(false);
    }
  };

  const handleDownloadProcessedPng = () => {
    if (!selectedImage?.processedPngUrl) return;
    const baseName = selectedImage.filename.replace(/\.[^/.]+$/, '');
    const link = document.createElement('a');
    link.href = selectedImage.processedPngUrl;
    link.download = `nm-bg-remover-${baseName || 'cutout'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndLoadFile(file, 'file');
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndLoadFile(file, 'drop');
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Main Upload & Preview Card */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={`relative bg-white rounded-2xl border-2 transition-all duration-150 shadow-lg shadow-blue-950/5 ${
          isDragging
            ? 'border-[#2563EB] bg-blue-50/40 ring-4 ring-blue-500/15'
            : selectedImage
            ? 'border-slate-200'
            : 'border-dashed border-blue-300 hover:border-blue-500'
        }`}
      >
        {/* Error Alert Banner */}
        {errorMsg && (
          <div
            role="alert"
            className="m-5 mb-0 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start justify-between gap-3 text-rose-900"
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Background Removal / Upload Error</p>
                <p className="text-rose-700 mt-0.5 leading-relaxed">{errorMsg}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="p-1 text-rose-500 hover:text-rose-800 rounded-md cursor-pointer"
              aria-label="Dismiss error message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Clipboard / Info Notice Banner */}
        {statusNotice && (
          <div className="m-5 mb-0 p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-3 text-xs text-blue-900">
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-blue-600 hover:text-blue-900 font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* STATE A: No Image Selected Yet (Dropzone UI) */}
        {!selectedImage ? (
          <div className="p-8 sm:p-12 text-center space-y-6">
            {/* Upload Icon Emblem */}
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 border border-blue-200/80 flex items-center justify-center shadow-xs">
              <Upload className="w-7 h-7 text-[#2563EB]" />
            </div>

            <div className="space-y-2 max-w-md mx-auto">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {isDragging
                  ? 'Drop your image here to preview'
                  : 'Drag and drop your image here'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Or select an image from your device, clipboard, or direct URL
              </p>
            </div>

            {/* Primary Blue Upload Button + Secondary Paste & URL Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoadingImage}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] active:bg-blue-800 rounded-xl shadow-md shadow-blue-600/20 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {isLoadingImage ? 'Loading Image...' : 'Upload Image'}
                </span>
              </button>

              <button
                type="button"
                onClick={handlePasteButtonClick}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardPaste className="w-4 h-4 text-purple-600" />
                <span>Paste Image</span>
              </button>

              <button
                type="button"
                onClick={() => setShowUrlInput((prev) => !prev)}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showUrlInput
                    ? 'bg-purple-100 text-purple-900 border border-purple-300'
                    : 'text-slate-700 bg-slate-100 hover:bg-slate-200/80'
                }`}
              >
                <Link2 className="w-4 h-4 text-blue-600" />
                <span>Image URL</span>
              </button>
            </div>

            {/* Collapsible Image URL Form */}
            {showUrlInput && (
              <form
                onSubmit={handleLoadImageUrl}
                className="max-w-lg mx-auto pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <input
                  type="text"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="https://example.com/photo.jpg or sample path"
                  className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={isLoadingImage}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Load URL
                </button>
              </form>
            )}

            {/* Supported Formats & Configurable Max File Size Metadata Bar */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
              <span>
                Supported formats:{' '}
                <strong className="font-semibold text-slate-700">
                  {config.supportedFormatsLabel}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <div className="inline-flex items-center gap-1.5">
                <span>
                  Max file size:{' '}
                  <strong className="font-mono tabular-nums font-semibold text-slate-700">
                    {config.maxFileSizeMB} MB
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setShowConfigPopover((prev) => !prev)}
                  className="text-blue-600 hover:text-blue-800 underline underline-offset-2 text-[11px] font-medium cursor-pointer"
                  title="Configure maximum allowed upload file size"
                >
                  (Configure)
                </button>
              </div>
              <span aria-hidden="true">·</span>
              <span>Shortcut: Ctrl+V / ⌘+V</span>
            </div>

            {/* Configurable Max Size Inline Control */}
            {showConfigPopover && (
              <div className="max-w-sm mx-auto p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-slate-700">
                  Max Upload Size Limit:
                </span>
                <div className="flex items-center gap-1.5">
                  {[5, 10, 15, 25].map((sizeMB) => (
                    <button
                      key={sizeMB}
                      type="button"
                      onClick={() => onChangeMaxSizeMB(sizeMB)}
                      className={`px-2.5 py-1 rounded-md font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                        config.maxFileSizeMB === sizeMB
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-400'
                      }`}
                    >
                      {sizeMB}MB
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Small Privacy Notice */}
            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                Privacy Notice: Selected images are validated locally in your browser and processed securely via the server-side Photoroom API.
              </span>
            </div>
          </div>
        ) : (
          /* STATE B: Valid Image Selected — Show Preview, Photoroom AI Removal, Dimensions & Controls */
          <div className="p-6 sm:p-8 space-y-6">
            {/* Top Status Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {selectedImage.processedPngUrl
                      ? 'Background Removed via Photoroom Sandbox API'
                      : 'Image Validated & Ready for AI Background Removal'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedImage.processedPngUrl
                      ? 'Processed transparent PNG ready for download or studio editing'
                      : 'Client-side preview loaded · Click Remove Background with AI or Edit Image'}
                  </p>
                </div>
              </div>

              {/* Replace & Remove Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
                  <span>Replace Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setStatusNotice(null);
                    onSelectImage(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Image</span>
                </button>
              </div>
            </div>

            {/* Preview + File Metadata Details Split */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Left 7 Cols: Original vs Processed PNG Preview */}
              <div className="md:col-span-7 flex flex-col border border-slate-200 rounded-xl overflow-hidden">
                {selectedImage.processedPngUrl && (
                  <div className="flex items-center justify-between px-4 py-2 bg-slate-100 border-b border-slate-200 text-xs">
                    <span className="font-semibold text-slate-700">
                      Preview Layer
                    </span>
                    <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setPreviewTab('processed')}
                        className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                          previewTab === 'processed'
                            ? 'bg-white text-blue-700 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Processed PNG
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewTab('original')}
                        className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                          previewTab === 'original'
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Original
                      </button>
                    </div>
                  </div>
                )}

                <div
                  className={`relative p-4 flex flex-col items-center justify-center min-h-[260px] ${
                    selectedImage.processedPngUrl && previewTab === 'processed'
                      ? 'alpha-checkerboard-light'
                      : 'bg-slate-50'
                  }`}
                >
                  <img
                    src={
                      selectedImage.processedPngUrl && previewTab === 'processed'
                        ? selectedImage.processedPngUrl
                        : selectedImage.previewUrl
                    }
                    alt={`Preview of ${selectedImage.filename}`}
                    referrerPolicy="no-referrer"
                    className="max-h-[280px] w-auto object-contain rounded-lg shadow-sm"
                  />

                  {isRemovingBg && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2.5">
                      <Loader2 className="w-7 h-7 text-[#2563EB] animate-spin" />
                      <span className="text-xs font-semibold text-slate-800">
                        Removing background via Photoroom Sandbox API...
                      </span>
                    </div>
                  )}

                  <span className="mt-2.5 text-[11px] text-slate-500">
                    {selectedImage.processedPngUrl && previewTab === 'processed'
                      ? `Processed Transparent PNG (${selectedImage.width} × ${selectedImage.height} px)`
                      : `Original Uploaded Image Preview (${selectedImage.width} × ${selectedImage.height} px)`}
                  </span>
                </div>
              </div>

              {/* Right 5 Cols: Thumbnail + Filename + Dimensions + Actions */}
              <div className="md:col-span-5 space-y-4">
                {/* Thumbnail & Filename Card */}
                <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="w-14 h-14 rounded-lg overflow-hidden border border-slate-300 alpha-checkerboard-light shrink-0 flex items-center justify-center">
                    <img
                      src={
                        selectedImage.processedPngUrl || selectedImage.previewUrl
                      }
                      alt={`Thumbnail of ${selectedImage.filename}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">Selected File</p>
                    <p
                      className="text-sm font-bold text-slate-900 truncate"
                      title={selectedImage.filename}
                    >
                      {selectedImage.filename}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-blue-700 mt-0.5">
                      {selectedImage.width} × {selectedImage.height} px
                    </p>
                  </div>
                </div>

                {/* Structured Technical Metadata List */}
                <dl className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <dt className="text-slate-500">Dimensions</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                      {selectedImage.width} × {selectedImage.height} px
                    </dd>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <dt className="text-slate-500">File Size</dt>
                    <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                      {formatFileSize(
                        selectedImage.processedSizeBytes ||
                          selectedImage.sizeBytes
                      )}
                    </dd>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <dt className="text-slate-500">Format</dt>
                    <dd className="font-mono uppercase font-semibold text-slate-900 mt-0.5">
                      {selectedImage.processedPngUrl
                        ? 'PNG (RGBA)'
                        : selectedImage.mimeType.replace('image/', '')}
                    </dd>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <dt className="text-slate-500">Input Method</dt>
                    <dd className="font-semibold text-slate-900 capitalize mt-0.5">
                      {selectedImage.sourceType}
                    </dd>
                  </div>
                </dl>

                {/* Primary AI Background Removal / Download & Edit Image Actions */}
                <div className="space-y-2.5">
                  {!selectedImage.processedPngUrl ? (
                    <button
                      type="button"
                      disabled={isRemovingBg}
                      onClick={handleRunPhotoroomRemoval}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] disabled:opacity-60 rounded-xl shadow-md shadow-blue-600/15 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isRemovingBg ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Removing Background...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Remove Background</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDownloadProcessedPng}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] rounded-xl shadow-md shadow-blue-600/15 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download PNG</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onEditImage(selectedImage)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
                    <span>
                      {selectedImage.processedPngUrl
                        ? 'Edit Background (Colors, Gradients & Photos)'
                        : 'Edit Image & Background Studio'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Privacy Notice */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  {config.apiEndpointConfigured
                    ? `Connected to Photoroom Sandbox API via server-side ${config.apiEndpointPath}`
                    : `Backend AI API endpoint: ${config.apiEndpointPath}`}
                </span>
              </div>
              <span className="font-mono tabular-nums text-slate-400">
                Max limit: {config.maxFileSizeMB} MB ({config.supportedFormatsLabel})
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
