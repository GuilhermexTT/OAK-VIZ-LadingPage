'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { getOptimizedCloudinaryUrl } from '@/sanity/lib/image';
import FocusFrame from '@/components/fx/FocusFrame';


type Project = {
  _id: string;
  title: string;
  slug: string;
  imageUrl: string;
  photoCount?: number;
};

interface ProjectGridProps {
  projects: Project[];
}

export default function ProjectGrid({ projects }: ProjectGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 lg:gap-16 max-w-4xl mx-auto">
      {projects.map((project, index) => (
        <motion.div
          key={project._id}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, delay: (index % 2) * 0.2 }}
        >
          <Link href={`/projeto/${project.slug}`} data-cursor="Ver" className="group block h-full w-full">
            <div className="flex flex-col cursor-pointer bg-white rounded-[24px] overflow-hidden shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.15)] transition-all duration-500 h-full">
              {/* Image Container */}
              <div className="relative w-full aspect-[4/5] overflow-hidden">
                <FocusFrame className="absolute inset-0" label={String(index + 1).padStart(2, '0')} delay={(index % 2) * 0.15}>
                  <Image
                    src={getOptimizedCloudinaryUrl(project.imageUrl, 1000) || '/placeholder.jpg'}
                    alt={project.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-1000 group-hover:scale-105"
                  />
                </FocusFrame>
              </div>
              {/* Text Area */}
              <div className="p-8 md:p-10 flex flex-col justify-center items-center flex-grow bg-white">
                <h3 className="text-verde-claro-1 font-serif text-xl md:text-2xl tracking-widest uppercase text-center">
                  {project.title}
                </h3>
                {project.photoCount ? (
                  <span className="mt-3 text-[9px] md:text-[10px] font-semibold uppercase tracking-[0.25em] tabular-nums text-marrom-escuro-1/40">
                    {project.photoCount} fotos
                  </span>
                ) : null}
              </div>
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
