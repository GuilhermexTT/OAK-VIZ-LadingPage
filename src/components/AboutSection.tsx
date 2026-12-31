'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import OakLogo from '@/components/fx/OakLogo';

export default function AboutSection() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const imgY = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);
  const imgScale = useTransform(scrollYProgress, [0, 0.5, 1], [1.1, 1, 1.1]);
  const markRotate = useTransform(scrollYProgress, [0, 1], [-25, 25]);
  const markY = useTransform(scrollYProgress, [0, 1], ['-10%', '10%']);

  return (
    <section ref={ref} id="sobre" className="relative bg-[#14250A] text-[#F8F6E5] py-24 md:py-32 px-8 overflow-hidden force-dark-section">
      {/* Símbolo da Oak Viz gigante ao fundo, girando devagar com o scroll */}
      <motion.div aria-hidden style={{ rotate: markRotate, y: markY }} className="pointer-events-none absolute -right-[15%] top-[5%] w-[70vw] max-w-[900px] text-[#F8F6E5] opacity-[0.05]">
        <OakLogo symbolOnly intro={false} className="w-full h-auto" title="" />
      </motion.div>
      <div className="relative container mx-auto max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center">
          
          {/* Image Column */}
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="relative w-full aspect-[4/5] lg:aspect-[3/4] bg-[#DC9949] rounded-[24px] overflow-hidden shadow-2xl p-6 md:p-12"
          >
            <motion.div style={{ y: imgY, scale: imgScale }} className="absolute inset-6 md:inset-12">
              <Image 
                src="/identidade-visual/sobre-nos.jpg"
                alt="Sobre a Oak Viz"
                fill
                className="object-contain"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </motion.div>
          </motion.div>

          {/* Text Column */}
          <motion.div 
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
            className="flex flex-col justify-center"
          >
            <h2 className="font-classic text-5xl md:text-6xl mb-10 tracking-tight font-light italic">
              Sobre a Oak Viz
            </h2>
            
            <div className="space-y-8 text-base md:text-lg text-[#F8F6E5]/80 leading-relaxed font-light text-justify tracking-wide">
              <p>
                A Oak Viz é uma produtora audiovisual especializada em elevar o posicionamento de marcas e profissionais e eternizar os momentos mais importantes da vida de cada casal.
              </p>
              <p>
                Nascemos com o propósito de unir a solidez do mercado corporativo à sensibilidade da fotografia de casamento, criando imagens que transmitem autoridade e valor às marcas e guardam, com delicadeza e verdade, a emoção de cada celebração.
              </p>
              <p>
                Entregamos soluções visuais completas e estratégicas para o mercado corporativo, o mercado imobiliário e para casamentos.
              </p>
              <p>
                Nosso trabalho abrange desde retratos executivos de alto nível e vídeos institucionais até a cobertura de eventos empresariais e a fotografia de casamentos, sempre com olhar atento aos detalhes que tornam cada história única.
              </p>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
