import React, { useEffect, useState } from 'react';
import { ArrowUpRight, MoveHorizontal } from 'lucide-react';
import { STUDIO_SAMPLES, SampleAsset } from '../data/samples';
import { BACKDROP_PRESETS, processImageBackground } from '../utils/bgRemover';

interface BeforeAfterSectionProps {
  onLoadSampleIntoUploader: (sample: SampleAsset) => void;
}

export const BeforeAfterSection: React.FC<BeforeAfterSectionProps> = ({
  onLoadSampleIntoUploader,
}) => {
  const [selectedSample, setSelectedSample] = useState<SampleAsset>(
    STUDIO_SAMPLES[0]
  );
  const [sampleCutoutUrl, setSampleCutoutUrl] = useState<string | null>(null);
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [displayLayout, setDisplayLayout] = useState<'side-by-side' | 'slider'>(
    'side-by-side'
  );

  // Generate the sample reference demonstration image strictly for the clearly labeled Sample Before/After showcase
  useEffect(() => {
    let cancelled = false;
    processImageBackground(
      selectedSample.src,
      selectedSample.recommendedOptions,
      BACKDROP_PRESETS[0],
      '',
      []
    )
      .then((res) => {
        if (!cancelled) {
          setSampleCutoutUrl(res.cutoutDataUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSampleCutoutUrl(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSample]);

  return (
    <section className="py-16 border-t border-slate-200/80">
      <div className="max-w-[1280px] mx-auto px-6 space-y-10">
        {/* Section Header + Category Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-blue-600">
              Clearly Labeled Sample Reference Showcase
            </p>
            <h2
              style={{ textWrap: 'balance' }}
              className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight"
            >
              Example Before and After Comparisons
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Explore pre-calibrated studio sample images demonstrating original photography alongside isolated subject reference frames.
            </p>
          </div>

          {/* Interactive Sample Selector Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl">
              {STUDIO_SAMPLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => setSelectedSample(sample)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedSample.id === sample.id
                      ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sample.category}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => setDisplayLayout('side-by-side')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  displayLayout === 'side-by-side'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Side-by-Side
              </button>
              <button
                type="button"
                onClick={() => setDisplayLayout('slider')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  displayLayout === 'slider'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Interactive Slider
              </button>
            </div>
          </div>
        </div>

        {/* Display Container */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          {displayLayout === 'side-by-side' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* BEFORE Card */}
              <div className="flex flex-col rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200 text-xs">
                  <span className="font-bold text-slate-900">
                    BEFORE · Sample Input Photo
                  </span>
                  <span className="text-slate-500">
                    {selectedSample.title} · {selectedSample.resolutionLabel}
                  </span>
                </div>
                <div className="flex items-center justify-center p-6 min-h-[340px]">
                  <img
                    src={selectedSample.src}
                    alt={`Sample Before: ${selectedSample.title}`}
                    referrerPolicy="no-referrer"
                    className="max-h-[320px] w-auto object-contain rounded-lg shadow-sm"
                  />
                </div>
                <div className="px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-500">
                  Original unedited studio photograph with solid background
                </div>
              </div>

              {/* AFTER Card */}
              <div className="flex flex-col rounded-xl border border-slate-200 overflow-hidden alpha-checkerboard-light">
                <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200 text-xs">
                  <span className="font-bold text-purple-700">
                    AFTER · Sample Isolated Reference
                  </span>
                  <span className="text-slate-500">
                    Alpha Checkerboard Demonstration
                  </span>
                </div>
                <div className="flex items-center justify-center p-6 min-h-[340px]">
                  <img
                    src={sampleCutoutUrl || selectedSample.src}
                    alt={`Sample After Reference: ${selectedSample.title}`}
                    referrerPolicy="no-referrer"
                    className="max-h-[320px] w-auto object-contain rounded-lg"
                  />
                </div>
                <div className="px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-500">
                  Sample demonstration cutout on transparent alpha grid
                </div>
              </div>
            </div>
          ) : (
            /* Interactive Split Slider View */
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="relative rounded-xl border border-slate-200 overflow-hidden alpha-checkerboard-light flex items-center justify-center min-h-[380px] select-none">
                <img
                  src={sampleCutoutUrl || selectedSample.src}
                  alt={`Sample After: ${selectedSample.title}`}
                  referrerPolicy="no-referrer"
                  className="max-h-[360px] w-auto object-contain pointer-events-none"
                />
                <div
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  className="absolute inset-0 flex items-center justify-center bg-slate-100 pointer-events-none"
                >
                  <img
                    src={selectedSample.src}
                    alt={`Sample Before: ${selectedSample.title}`}
                    referrerPolicy="no-referrer"
                    className="max-h-[360px] w-auto object-contain"
                  />
                </div>

                {/* Divider */}
                <div
                  style={{ left: `${sliderPos}%` }}
                  className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-gradient-to-b from-[#2563EB] to-[#7C3AED] pointer-events-none"
                >
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white flex items-center justify-center shadow-md">
                    <MoveHorizontal className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 px-2">
                <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                  Sample Before (0%)
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderPos}
                  onChange={(e) => setSliderPos(parseInt(e.target.value, 10))}
                  className="flex-1 accent-[#2563EB] cursor-pointer"
                  aria-label="Before and after comparison position"
                />
                <span className="text-xs font-semibold text-purple-700 whitespace-nowrap">
                  Sample After (100%)
                </span>
              </div>
            </div>
          )}

          {/* Bottom Bar: Sample Note + Load Sample into Main Uploader */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-slate-500">
              <span>Sample Asset: </span>
              <strong className="text-slate-800">{selectedSample.title}</strong>
              <span aria-hidden="true"> · </span>
              <span>Category: {selectedSample.category}</span>
              <span aria-hidden="true"> · </span>
              <span>Clearly labeled demonstration sample</span>
            </div>

            <button
              type="button"
              onClick={() => onLoadSampleIntoUploader(selectedSample)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Load This Sample into Uploader</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
