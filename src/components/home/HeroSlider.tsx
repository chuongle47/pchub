'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, Bot, ChevronLeft, ChevronRight } from 'lucide-react';
import { useUIStore } from '@/lib/store';
import { DEFAULT_HOME_BANNERS, type HomeBannerItem } from '@/lib/banners-data';

interface HeroSliderProps {
  initialBanners?: HomeBannerItem[];
}

export default function HeroSlider({ initialBanners }: HeroSliderProps) {
  const setChatOpen = useUIStore((s) => s.setChatOpen);
  const slides =
    initialBanners && initialBanners.length > 0 ? initialBanners : DEFAULT_HOME_BANNERS;

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [imgRatio, setImgRatio] = useState<number>(16 / 9);
  const heroImgRef = useRef<HTMLImageElement | null>(null);

  const safeIndex = activeIndex >= slides.length ? 0 : activeIndex;
  const activeBanner = slides[safeIndex] || DEFAULT_HOME_BANNERS[0];
  const currentImgSrc = activeBanner.imageUrl || '/images/hero-pc.jpg';

  const updateRatioFromImage = (img: HTMLImageElement | null) => {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    if (Number.isFinite(ratio) && ratio > 0.2 && ratio < 10) {
      setImgRatio(ratio);
    }
  };

  useEffect(() => {
    if (heroImgRef.current?.complete && heroImgRef.current.naturalWidth > 0) {
      updateRatioFromImage(heroImgRef.current);
    } else {
      setImgRatio(16 / 9);
    }
  }, [currentImgSrc]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      className="home-hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{
        background:
          activeBanner.bgGradient ||
          'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #1d4ed8 100%)',
        color: '#fff',
        padding: 'clamp(32px, 5vw, 52px) 0 clamp(36px, 5vw, 56px)',
        position: 'relative',
        overflow: 'hidden',
        transition: 'background 0.45s ease',
      }}
    >
      {/* Background glow effects */}
      <div
        style={{
          position: 'absolute',
          top: '-10%',
          right: '15%',
          width: '500px',
          height: '500px',
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, rgba(37, 99, 235, 0.15) 50%, rgba(0, 0, 0, 0) 75%)',
          pointerEvents: 'none',
        }}
      />

      <div
        className="home-hero-grid"
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '0 16px',
          display: 'grid',
          gap: '24px',
          alignItems: 'center',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* Left Column: Content */}
        <div>
          <h1
            style={{
              fontSize: 'clamp(24px, 4.8vw, 38px)',
              fontWeight: 900,
              lineHeight: 1.25,
              marginBottom: '14px',
              letterSpacing: '-0.5px',
            }}
          >
            <span style={{ color: '#ffffff', display: 'block' }}>
              {activeBanner.titleLine1}
            </span>
            {activeBanner.titleLine2 && (
              <span
                style={{
                  background:
                    'linear-gradient(135deg, #38bdf8 0%, #60a5fa 50%, #93c5fd 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  display: 'block',
                }}
              >
                {activeBanner.titleLine2}
              </span>
            )}
          </h1>

          {activeBanner.subtitle && (
            <p
              style={{
                color: '#cbd5e1',
                fontSize: '15px',
                lineHeight: '1.6',
                marginBottom: '28px',
                maxWidth: '520px',
              }}
            >
              {activeBanner.subtitle}
            </p>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Link
              href={activeBanner.primaryCtaLink || '/build-pc'}
              style={{
                background: '#2563eb',
                color: '#ffffff',
                padding: '12px 24px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '14px',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#1d4ed8';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#2563eb';
                e.currentTarget.style.transform = 'none';
              }}
            >
              {activeBanner.primaryCtaText || 'Build PC ngay'}
              <ArrowRight size={16} />
            </Link>

            {activeBanner.secondaryCtaText &&
              (activeBanner.secondaryCtaAction === 'link' ? (
                <Link
                  href={activeBanner.secondaryCtaLink || '/khuyen-mai'}
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    padding: '12px 20px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '14px',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {activeBanner.secondaryCtaText}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setChatOpen(true)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    padding: '12px 20px',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '14px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.25)';
                  }}
                >
                  <Bot size={16} style={{ color: '#38bdf8' }} />
                  {activeBanner.secondaryCtaText}
                </button>
              ))}
          </div>
        </div>

        {/* Right Column: Hero Visual Graphic (Auto-fit to image aspect ratio without cropping) */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            width: '100%',
          }}
        >
          {(() => {
            const clampedRatio = Math.min(2.1, Math.max(1.35, imgRatio));
            const idealMaxWidth = Math.min(580, Math.round(340 * clampedRatio));
            return (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  maxWidth: `${idealMaxWidth}px`,
                  aspectRatio: `${clampedRatio}`,
                  maxHeight: '340px',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  boxShadow:
                    '0 14px 34px rgba(15, 23, 42, 0.35), 0 0 28px rgba(56, 189, 248, 0.22)',
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  background: '#0f172a',
                }}
              >
                {/* Blurred ambient backdrop to fill any edge area seamlessly */}
                <img
                  src={currentImgSrc}
                  alt=""
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: 'blur(22px) brightness(0.72)',
                    transform: 'scale(1.14)',
                    pointerEvents: 'none',
                  }}
                />
                {/* Sharp foreground image auto-fitted cleanly without cropping */}
                <img
                  ref={heroImgRef}
                  key={activeBanner.id}
                  src={currentImgSrc}
                  alt={activeBanner.titleLine1 || 'Linh kiện PC chính hãng tại PCHub'}
                  onLoad={(e) => updateRatioFromImage(e.currentTarget)}
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    objectPosition: 'center',
                    display: 'block',
                  }}
                  onError={(e) => {
                    e.currentTarget.src = '/images/gpu-strix.jpg';
                  }}
                />
              </div>
            );
          })()}
        </div>
      </div>

      {/* Multi-slide controls (only rendered when 2+ active banners exist) */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Banner trước"
            style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '38px',
              height: '38px',
              borderRadius: '999px',
              border: '1px solid rgba(255,255,255,0.22)',
              background: 'rgba(15, 23, 42, 0.45)',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 2,
              backdropFilter: 'blur(4px)',
            }}
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Banner tiếp theo"
            style={{
              position: 'absolute',
              right: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '38px',
              height: '38px',
              borderRadius: '999px',
              border: '1px solid rgba(255,255,255,0.22)',
              background: 'rgba(15, 23, 42, 0.45)',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 2,
              backdropFilter: 'blur(4px)',
            }}
          >
            <ChevronRight size={20} />
          </button>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '8px',
              marginTop: '22px',
              position: 'relative',
              zIndex: 2,
            }}
          >
            {slides.map((slide, idx) => {
              const isCurrent = idx === safeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Chuyển sang banner ${idx + 1}`}
                  style={{
                    width: isCurrent ? '28px' : '9px',
                    height: '9px',
                    borderRadius: '999px',
                    border: 'none',
                    background: isCurrent ? '#38bdf8' : 'rgba(255,255,255,0.35)',
                    cursor: 'pointer',
                    transition: 'all 0.25s ease',
                    padding: 0,
                  }}
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}


