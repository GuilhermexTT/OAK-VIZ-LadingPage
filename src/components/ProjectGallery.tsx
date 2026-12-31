'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { getOptimizedCloudinaryUrl } from '@/sanity/lib/image';
import FocusFrame from '@/components/fx/FocusFrame';


interface ProjectGalleryProps {
  images: string[];
  projectTitle: string;
}

export default function ProjectGallery({ images, projectTitle }: ProjectGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const openLightbox = (index: number) => setSelectedIndex(index);
  const closeLightbox = () => setSelectedIndex(null);

  const showNext = (e?: React.MouseEvent | React.TouchEvent | any) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (selectedIndex !== null) {
      setSelectedIndex((selectedIndex + 1) % images.length);
    }
  };

  const showPrev = (e?: React.MouseEvent | React.TouchEvent | any) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (selectedIndex !== null) {
      setSelectedIndex((selectedIndex - 1 + images.length) % images.length);
    }
  };

  return (
    <div className="mb-24 px-4 md:px-0">
      {/* Hint Text */}
      <div className="flex flex-col items-center justify-center gap-2 mb-8 text-marrom-escuro-1/40 text-xs tracking-[0.2em] uppercase">
        <span className="animate-pulse">Clique na imagem para ampliar</span>
        <span className="text-[9px] opacity-60">No celular, deslize para navegar</span>
      </div>

      {/* Grid de Fotos */}
      <div className="columns-1 md:columns-2 gap-8 md:gap-16 space-y-8 md:space-y-16">
        {images.map((imgUrl, index) => (
          <motion.div 
            key={index} 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: (index % 2) * 0.1 }}
            className="relative w-full rounded-[24px] overflow-hidden break-inside-avoid group cursor-zoom-in shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)] transition-all duration-500"
            onClick={() => openLightbox(index)}
          >
            <FocusFrame label={String(index + 1).padStart(3, '0')}>
              <Image
                src={getOptimizedCloudinaryUrl(imgUrl, 1200)}
                alt={`Foto ${index + 1} de ${projectTitle}`}
                width={1200}
                height={1600}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="w-full h-auto object-cover transition-transform duration-[1500ms] ease-out group-hover:scale-[1.03]"
              />
            </FocusFrame>
            {/* Hover Overlay with Icon */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-500 flex items-center justify-center">
              <div className="opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0 transition-all duration-500 bg-white/10 backdrop-blur-md p-4 rounded-full border border-white/20">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 md:p-8 overflow-hidden touch-none"
            onClick={closeLightbox}
          >
            {/* Close Button */}
            <button 
              className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors z-[110] p-2"
              onClick={closeLightbox}
            >
              <X className="w-8 h-8 md:w-10 md:h-10" />
            </button>

            {/* Navigation Buttons (Desktop Only) */}
            <button 
              className="hidden md:flex absolute left-4 md:left-8 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors z-[110]"
              onClick={showPrev}
            >
              <ChevronLeft className="w-12 h-12" />
            </button>
            <button 
              className="hidden md:flex absolute right-4 md:right-8 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors z-[110]"
              onClick={showNext}
            >
              <ChevronRight className="w-12 h-12" />
            </button>

            {/* Image Container with Swipe Support */}
            <motion.div 
              key={selectedIndex}
              initial={{ scale: 0.9, opacity: 0, x: 20 }}
              animate={{ scale: 1, opacity: 1, x: 0 }}
              exit={{ scale: 1.1, opacity: 0, x: -20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.6}
              onDragEnd={(_, info) => {
                const threshold = 50;
                if (info.offset.x < -threshold) showNext();
                else if (info.offset.x > threshold) showPrev();
              }}
              className="relative w-full h-full max-w-6xl max-h-[80vh] flex items-center justify-center cursor-grab active:cursor-grabbing"
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={getOptimizedCloudinaryUrl(images[selectedIndex], 2000)}
                alt={`Ampliada ${selectedIndex + 1}`}
                fill
                className="object-contain pointer-events-none select-none"
                quality={100}
                priority
              />
            </motion.div>

            {/* Visor discreto: cantos, contador e flash rápido ao trocar de foto */}
            <motion.div
              key={`flash-${selectedIndex}`}
              aria-hidden
              className="absolute inset-0 z-[105] bg-[#F8F6E5] pointer-events-none"
              initial={{ opacity: 0.18 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            />
            <div aria-hidden className="absolute inset-4 md:inset-8 z-[104] pointer-events-none text-[10px] md:text-[11px] font-semibold tracking-[0.2em] tabular-nums text-white/60">
              {['top-0 left-0 border-t border-l', 'top-0 right-0 border-t border-r', 'bottom-0 left-0 border-b border-l', 'bottom-0 right-0 border-b border-r'].map((c) => (
                <span key={c} className={`absolute w-6 h-6 md:w-10 md:h-10 ${c} border-white/40`} />
              ))}
              <div className="absolute top-2 left-3 md:top-3 md:left-5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D19C57]" /> PLAY
              </div>
            </div>

            {/* Bottom Controls / Info */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
              <div className="text-white/60 font-semibold tracking-[0.25em] text-[11px] tabular-nums">
                {String(selectedIndex + 1).padStart(4, '0')} / {String(images.length).padStart(4, '0')}
              </div>
              <div className="md:hidden flex items-center gap-2 text-white/40 text-[10px] uppercase tracking-widest animate-pulse">
                <ChevronLeft className="w-3 h-3" />
                <span>Deslize</span>
                <ChevronRight className="w-3 h-3" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
