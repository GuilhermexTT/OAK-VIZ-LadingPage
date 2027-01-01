'use client';

import Image from 'next/image';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { getOptimizedCloudinaryUrl } from '@/sanity/lib/image';
import CategoryDial from '@/components/fx/CategoryDial';


const defaultNiches = [
  {
    category: 'CASAMENTO',
    slug: 'casamento',
    imageUrl: '/identidade-visual/Casamento.jpg',
    position: 'center',
    scaleClass: 'scale-100 group-hover:scale-105'
  },
  {
    category: 'CORPORATIVO',
    slug: 'corporativo',
    imageUrl: '/identidade-visual/corporativo.jpg',
    position: 'center',
    scaleClass: 'scale-110 group-hover:scale-[1.15]'
  },
  {
    category: 'IMOBILIÁRIO',
    slug: 'imobiliario',
    imageUrl: '/identidade-visual/Imobiliario.jpg',
    position: '30% center',
    scaleClass: 'scale-100 group-hover:scale-105'
  }
];

type PortfolioItem = {
  _id?: string;
  category: string;
  slug?: string;
  imageUrl: string;
  position?: string;
  scaleClass?: string;
};

interface Props {
  portfolioItems?: PortfolioItem[];
}

export default function PortfolioSections({ portfolioItems = [] }: Props) {
  const displayItems = portfolioItems.length > 0 ? portfolioItems.map(item => ({
    ...item,
    position: 'center',
    scaleClass: 'scale-100 group-hover:scale-105'
  })) : defaultNiches;
  // começa na categoria do meio (corporativo, quando existir)
  const [turn, setTurn] = useState(() => {
    const i = displayItems.findIndex((n) => (n.slug ?? n.category.toLowerCase()).includes('corporativo'));
    return i >= 0 ? i : Math.floor(displayItems.length / 2);
  });
  const current = displayItems[((turn % displayItems.length) + displayItems.length) % displayItems.length];

  return (
    <section id="portfolio" className="bg-branco-creme-1 py-24 px-8 overflow-hidden">
      <div className="container mx-auto max-w-6xl">
        {/* Title Section */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="font-classic text-5xl md:text-6xl text-marrom-escuro-1 font-light tracking-tight">
            Trabalhos Selecionados
          </h2>
          <div className="w-12 h-[1px] bg-verde-claro-1 mx-auto mt-8"></div>
        </motion.div>

        {/* Roda de categorias: a categoria escolhida aparece em cima */}
        <div className="flex flex-col items-center md:flex-row md:justify-center md:gap-16 lg:gap-24">
          <Link href={current.slug ? `/portfolio/${current.slug}` : '#portfolio'} data-cursor="Abrir" className="group block w-full max-w-[420px] md:max-w-[440px] lg:max-w-[520px] md:shrink-0">
            <div className="relative w-full aspect-[3/2] md:aspect-[4/3] rounded-[24px] overflow-hidden shadow-[0_20px_50px_-20px_rgba(20,37,10,0.45)] bg-[#14250A]">
              <AnimatePresence initial={false}>
                <motion.div
                  key={current.category}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 1.06 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Image
                    src={getOptimizedCloudinaryUrl(current.imageUrl, 1000)}
                    alt={current.category}
                    fill
                    sizes="(max-width: 768px) 100vw, 520px"
                    className="object-cover transition-transform duration-1000 group-hover:scale-105"
                    style={{ objectPosition: current.position }}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </Link>

          <div className="flex flex-col items-center w-full md:w-auto">
          <div className="relative h-14 md:h-20 w-full md:w-[460px] mt-4 md:mt-0 overflow-hidden">
            <AnimatePresence initial={false}>
              <motion.span
                key={current.category}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -24 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 flex items-center justify-center text-[#14250A] font-classic text-3xl md:text-5xl tracking-[0.2em] font-light uppercase italic"
              >
                {current.category}
              </motion.span>
            </AnimatePresence>
          </div>

          <CategoryDial
            className="mt-4 md:mt-6"
            items={displayItems.map((n) => ({ key: n.slug ?? n.category, label: n.category, href: n.slug ? `/portfolio/${n.slug}` : undefined }))}
            turn={turn}
            onTurn={setTurn}
          />
          <p className="mt-6 text-[#587149] text-[10px] uppercase tracking-[0.3em] font-medium">Gire a roda para trocar</p>
          </div>
        </div>
      </div>
    </section>
  );
}
