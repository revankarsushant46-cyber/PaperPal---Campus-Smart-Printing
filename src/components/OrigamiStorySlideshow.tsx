import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import rushImg from '../assets/images/origami_v2_rush_1798563710695.jpg';
import wasteImg from '../assets/images/origami_v2_waste_1798563710674.jpg';
import routingImg from '../assets/images/origami_v2_routing_1798563711375.jpg';
import pickupImg from '../assets/images/origami_v2_pickup_1798563712673.jpg';

interface StorySlide {
  id: string;
  step: string;
  kicker: string;
  title: string;
  description: string;
  image: string;
  alt: string;
  objectPosition: string;
}

const STORY_SLIDES: StorySlide[] = [
  {
    id: 'rush',
    step: '01',
    kicker: 'The Problem',
    title: 'The 8:45 AM print rush',
    description:
      'Long counter queues build before every lecture and submission deadline, costing students valuable time just to print a few pages.',
    image: rushImg,
    alt: 'Sculptural origami diorama of students waiting in a morning campus queue under sunlit archways behind tall paper stacks and a copier',
    objectPosition: 'object-[68%_45%] md:object-center',
  },
  {
    id: 'waste',
    step: '02',
    kicker: 'Hidden Cost',
    title: 'Misprints, bad margins & guesswork',
    description:
      'Unchecked formatting, clipped edges, and unclear pricing lead to crumpled sheets, wasted ink, and stressful last-minute reprints.',
    image: wasteImg,
    alt: 'Sculptural dark charcoal origami printer bursting with crumpled white sheets and amber paper scraps',
    objectPosition: 'object-[65%_42%] md:object-center',
  },
  {
    id: 'routing',
    step: '03',
    kicker: 'How We Solve It',
    title: 'Pre-flight checked & smartly routed',
    description:
      'Upload from anywhere to catch margin issues automatically, unlock bulk rates, and route jobs straight to the fastest campus print hub.',
    image: routingImg,
    alt: 'Origami laptop and aligned paper stack under a glowing teal scan plane routed cleanly into three lit white print pavilions',
    objectPosition: 'object-[62%_42%] md:object-center',
  },
  {
    id: 'pickup',
    step: '04',
    kicker: 'Zero-Wait Handover',
    title: 'Fast pickup & sealed privacy',
    description:
      'Collect neatly bound copies in seconds once ready, or receive sensitive documents sealed in tamper-evident sleeves with OTP release.',
    image: pickupImg,
    alt: 'Dark slate pickup counter with teal edge glow holding a neat document stack, sealed teal privacy envelope, and floating white origami crane',
    objectPosition: 'object-[70%_35%] md:object-center',
  },
];

const AUTO_ADVANCE_MS = 3800;

export const OrigamiStorySlideshow: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const [[currentIndex, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [timerCycle, setTimerCycle] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  const totalSlides = STORY_SLIDES.length;
  const activeSlide = STORY_SLIDES[currentIndex];
  const autoAdvanceActive = !prefersReducedMotion && !isPaused && !isHovered && !hasFocus;

  const goToSlide = useCallback(
    (nextIndex: number, explicitDirection?: number) => {
      const normalized = ((nextIndex % totalSlides) + totalSlides) % totalSlides;
      setSlide(([prev]) => {
        if (normalized === prev) return [prev, explicitDirection ?? 1];
        const dir = explicitDirection ?? (normalized > prev ? 1 : -1);
        return [normalized, dir];
      });
      setTimerCycle((c) => c + 1);
    },
    [totalSlides]
  );

  const handleNext = useCallback(() => {
    setSlide(([prev]) => [(prev + 1) % totalSlides, 1]);
    setTimerCycle((c) => c + 1);
  }, [totalSlides]);

  const handlePrev = useCallback(() => {
    setSlide(([prev]) => [(prev - 1 + totalSlides) % totalSlides, -1]);
    setTimerCycle((c) => c + 1);
  }, [totalSlides]);

  useEffect(() => {
    if (!autoAdvanceActive) return;
    const timer = window.setTimeout(() => {
      handleNext();
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [autoAdvanceActive, timerCycle, handleNext]);

  // Preload all 4 slides so image transitions never flash blank
  useEffect(() => {
    STORY_SLIDES.forEach((slide) => {
      const img = new Image();
      img.src = slide.image;
    });
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 48) {
      if (delta < 0) handleNext();
      else handlePrev();
    }
  };

  const imageVariants = {
    enter: (dir: number) => ({
      x: prefersReducedMotion ? 0 : dir > 0 ? '7%' : '-7%',
      opacity: 0,
      scale: prefersReducedMotion ? 1 : 1.035,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
    },
    exit: (dir: number) => ({
      x: prefersReducedMotion ? 0 : dir > 0 ? '-5%' : '5%',
      opacity: 0,
      scale: prefersReducedMotion ? 1 : 0.99,
    }),
  };

  return (
    <section
      id="problem-to-solution"
      aria-roledescription="carousel"
      aria-label="From print queues to PaperPal"
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={(e) => {
        if ((e.target as HTMLElement)?.matches?.(':focus-visible')) {
          setHasFocus(true);
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setHasFocus(false);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="scroll-mt-16 w-full relative overflow-hidden bg-[#071118] border-b border-slate-900/10 dark:border-slate-800"
    >
      {/* Full-bleed cinematic 16:9-proportioned slide stage */}
      <div className="relative w-full h-[520px] sm:h-[550px] md:h-[590px] lg:h-[calc(100svh-4rem)] lg:min-h-[540px] lg:max-h-[760px] overflow-hidden bg-[#071118]">
        {/* Sliding & fading origami artwork layer */}
        <AnimatePresence initial={false} custom={direction} mode="sync">
          <motion.div
            key={activeSlide.id}
            custom={direction}
            variants={imageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              duration: prefersReducedMotion ? 0.14 : 0.42,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-0 will-change-transform bg-[#071118]"
          >
            <img
              src={activeSlide.image}
              alt={activeSlide.alt}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${activeSlide.objectPosition} select-none`}
              draggable={false}
            />
          </motion.div>
        </AnimatePresence>

        {/* Subtle top scrim for editorial label legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#040a0f]/75 via-[#040a0f]/25 to-transparent z-10"
        />

        {/* Bottom-left layered dark vignette ensuring crisp contrast under overlay text */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_115%_78%_at_18%_96%,rgba(4,10,15,0.96)_0%,rgba(4,10,15,0.84)_46%,rgba(4,10,15,0.34)_75%,rgba(4,10,15,0)_96%)] sm:bg-[radial-gradient(ellipse_85%_88%_at_10%_96%,rgba(4,10,15,0.94)_0%,rgba(4,10,15,0.74)_42%,rgba(4,10,15,0.24)_72%,rgba(4,10,15,0)_94%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[76%] sm:h-80 z-10 bg-gradient-to-t from-[#040a0f]/96 via-[#040a0f]/72 sm:via-[#040a0f]/52 to-transparent"
        />

        {/* Quiet top editorial header inside the slide */}
        <div className="absolute top-0 inset-x-0 z-20 px-6 sm:px-10 lg:px-14 xl:px-20 pt-6 sm:pt-8 flex items-center justify-between text-[11px] sm:text-xs font-medium tracking-[0.12em] uppercase text-slate-200/80">
          <span>Problem to Solution</span>
          <span className="tabular-nums text-teal-300/95">
            {activeSlide.step} / 0{totalSlides}
          </span>
        </div>

        {/* Bottom overlay bar: bottom-left fading copy + bottom-right minimal controls */}
        <div className="absolute inset-x-0 bottom-0 z-20 px-6 sm:px-10 lg:px-14 xl:px-20 pb-7 sm:pb-10 lg:pb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          {/* Bottom-left text block inside the vignette */}
          <div
            className="max-w-xl min-h-[128px] sm:min-h-[140px] flex flex-col justify-end"
            aria-live="polite"
            aria-atomic="true"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide.id}
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -6 }}
                transition={{
                  duration: prefersReducedMotion ? 0.12 : 0.22,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="space-y-2.5"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-teal-300 tracking-wide">
                  <span className="tabular-nums">{activeSlide.step}</span>
                  <span aria-hidden="true" className="text-white/40">·</span>
                  <span>{activeSlide.kicker}</span>
                </div>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl xl:text-[2.65rem] font-bold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
                  {activeSlide.title}
                </h2>
                <p className="text-sm sm:text-[15px] lg:text-base text-slate-200/90 leading-relaxed max-w-lg">
                  {activeSlide.description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom-right navigation: 4-step progress track + Prev/Pause/Next buttons */}
          <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-4 shrink-0">
            {/* Step progress indicators */}
            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label="Story slides"
            >
              {STORY_SLIDES.map((slide, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Go to slide ${idx + 1}: ${slide.title}`}
                    onClick={() => goToSlide(idx, idx > currentIndex ? 1 : -1)}
                    className="group relative h-6 flex items-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-sm px-0.5"
                  >
                    <span
                      className={`relative block h-[3px] rounded-full overflow-hidden transition-all duration-300 ${
                        isActive
                          ? 'w-11 sm:w-14 bg-white/30'
                          : 'w-6 sm:w-7 bg-white/25 group-hover:bg-white/45'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          key={`${activeSlide.id}-${timerCycle}-${autoAdvanceActive ? 'play' : 'pause'}`}
                          initial={{ scaleX: autoAdvanceActive ? 0 : 1 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: autoAdvanceActive ? AUTO_ADVANCE_MS / 1000 : 0.25,
                            ease: 'linear',
                          }}
                          className="absolute inset-0 origin-left bg-teal-400 rounded-full"
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Arrow & playback controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
                className="w-10 h-10 rounded-full border border-white/20 bg-slate-950/45 hover:bg-slate-900/75 text-white/90 hover:text-white backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              >
                {isPaused ? <Play className="w-4 h-4 ml-0.5" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous slide"
                className="w-10 h-10 rounded-full border border-white/20 bg-slate-950/45 hover:bg-slate-900/75 text-white backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next slide"
                className="w-10 h-10 rounded-full border border-white/20 bg-slate-950/45 hover:bg-slate-900/75 text-white backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
