/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { ImageUploaderCard } from './components/ImageUploaderCard';
import { ImageEditorModal } from './components/ImageEditorModal';
import { BeforeAfterSection } from './components/BeforeAfterSection';
import {
  HowItWorksSection,
  MainFeaturesSection,
  PricingSection,
  PrivacySection,
  FaqSection,
  FooterSection,
  FooterInfoModal,
  FooterDialogType,
  LoginModal,
} from './components/HomepageSections';
import {
  DEFAULT_UPLOAD_CONFIG,
  SelectedImageMeta,
  UploadConfig,
} from './config/uploadConfig';
import { STUDIO_SAMPLES, SampleAsset } from './data/samples';

export default function App() {
  const [uploadConfig, setUploadConfig] = useState<UploadConfig>(
    DEFAULT_UPLOAD_CONFIG
  );
  const [selectedImage, setSelectedImage] = useState<SelectedImageMeta | null>(
    null
  );
  const [editingImage, setEditingImage] = useState<SelectedImageMeta | null>(
    null
  );
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [footerDialog, setFooterDialog] = useState<FooterDialogType>(null);

  // Check backend /api/health on mount to verify server-side Photoroom API configuration
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data: { aiProviderConfigured?: boolean }) => {
        if (typeof data.aiProviderConfigured === 'boolean') {
          setUploadConfig((prev) => ({
            ...prev,
            apiEndpointConfigured: Boolean(data.aiProviderConfigured),
          }));
        }
      })
      .catch(() => {
        // Keep default if offline
      });
  }, []);

  const handleUpdateMaxFileSizeMB = (newMaxMB: number) => {
    setUploadConfig((prev) => ({
      ...prev,
      maxFileSizeMB: newMaxMB,
      maxFileSizeBytes: newMaxMB * 1024 * 1024,
    }));
  };

  const handleLoadSampleIntoUploader = (sample: SampleAsset) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setSelectedImage({
        id: `sample-${sample.id}-${Date.now()}`,
        filename: `${sample.id}.jpg`,
        previewUrl: sample.src,
        width: img.naturalWidth || 1024,
        height: img.naturalHeight || 1024,
        sizeBytes: 384 * 1024,
        mimeType: 'image/jpeg',
        sourceType: 'sample',
        selectedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
      document
        .getElementById('background-remover')
        ?.scrollIntoView({ behavior: 'smooth' });
    };
    img.src = sample.src;
  };

  return (
    <div id="home" className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Responsive Navigation Header */}
      <Header onOpenLogin={() => setLoginModalOpen(true)} />

      {/* Main Content */}
      <main className="flex-1">
        {/* HERO & IMAGE UPLOADER SECTION */}
        <section
          id="background-remover"
          className="relative py-14 sm:py-20 px-6 bg-gradient-to-b from-blue-50/60 via-purple-50/25 to-white"
        >
          <div className="max-w-[1280px] mx-auto space-y-10">
            {/* Hero Typography */}
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <p className="text-xs sm:text-sm font-semibold tracking-wide text-blue-600">
                NM BG Remover · AI Background Remover by NM
              </p>
              <h1
                style={{ textWrap: 'balance' }}
                className="text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-slate-900 leading-[1.12]"
              >
                Remove Image Background Automatically
              </h1>
              <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto">
                Remove image backgrounds in seconds with AI.
              </p>
            </div>

            {/* Interactive Upload & Preview Card */}
            <ImageUploaderCard
              config={uploadConfig}
              onChangeMaxSizeMB={handleUpdateMaxFileSizeMB}
              selectedImage={selectedImage}
              onSelectImage={setSelectedImage}
              onEditImage={(img) => setEditingImage(img)}
            />

            {/* Quick Sample Image Try-Out Bar */}
            <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-center gap-3 pt-2">
              <span className="text-xs font-medium text-slate-500">
                No image on hand? Try a calibrated sample:
              </span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {STUDIO_SAMPLES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleLoadSampleIntoUploader(sample)}
                    className="group inline-flex items-center gap-2 pr-3 pl-1.5 py-1 rounded-xl bg-white hover:bg-blue-50/60 border border-slate-200 hover:border-blue-300 shadow-2xs transition-all cursor-pointer"
                  >
                    <img
                      src={sample.src}
                      alt={sample.title}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-lg object-cover"
                    />
                    <span className="text-xs font-semibold text-slate-700 group-hover:text-blue-700 whitespace-nowrap">
                      {sample.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS (3 STEPS) */}
        <HowItWorksSection />

        {/* MAIN FEATURES */}
        <MainFeaturesSection />

        {/* EXAMPLE BEFORE AND AFTER AREA (CLEARLY LABELED SAMPLES) */}
        <BeforeAfterSection
          onLoadSampleIntoUploader={handleLoadSampleIntoUploader}
        />

        {/* PRICING */}
        <PricingSection
          onSelectPlan={(planName) => {
            if (planName === 'Free Starter') {
              document
                .getElementById('background-remover')
                ?.scrollIntoView({ behavior: 'smooth' });
            } else if (planName === 'Enterprise API') {
              setFooterDialog('contact');
            } else {
              setLoginModalOpen(true);
            }
          }}
        />

        {/* PRIVACY SECTION */}
        <PrivacySection />

        {/* FAQ SECTION */}
        <FaqSection />
      </main>

      {/* FOOTER WITH ABOUT, CONTACT, PRIVACY POLICY & TERMS */}
      <FooterSection onOpenDialog={(type) => setFooterDialog(type)} />

      {/* EDIT IMAGE WORKSPACE MODAL */}
      {editingImage && (
        <ImageEditorModal
          image={editingImage}
          config={uploadConfig}
          onClose={() => setEditingImage(null)}
          onReplaceClick={() => {
            setEditingImage(null);
            setSelectedImage(null);
          }}
          onUpdateImage={(updated) => {
            setSelectedImage(updated);
            setEditingImage(updated);
          }}
        />
      )}

      {/* LOGIN MODAL */}
      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />

      {/* FOOTER LEGAL & CONTACT DIALOGS */}
      <FooterInfoModal
        type={footerDialog}
        onClose={() => setFooterDialog(null)}
      />
    </div>
  );
}
