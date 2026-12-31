import Navbar from "@/components/Navbar"; // Updated: 2024-05-08 21:07
import Hero from "@/components/Hero";
import HeroVisor from "@/components/HeroVisor";
import HeroRastro from "@/components/HeroRastro";

// Qual abertura usar: "flutuante" (padrão), "visor" ou "rastro".
const HERO_VARIANT = process.env.NEXT_PUBLIC_HERO_VARIANT || "flutuante";
import Marquee from "@/components/fx/Marquee";
import Preloader from "@/components/fx/Preloader";
import PortfolioSections from "@/components/PortfolioSections";
import AboutSection from "@/components/AboutSection";
import TestimonialsSection from "@/components/TestimonialsSection";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";
import BackToTop from "@/components/BackToTop";
import { client } from "@/sanity/lib/client";

// Desliga o cache para que edições no Sanity sejam refletidas instantaneamente ao atualizar a página
export const revalidate = 0;

export default async function Home() {
  // Fetch testimonials
  const testimonials = await client.fetch(`
    *[_type == "testimonial"]{
      _id,
      name,
      role,
      quote,
      "imageUrl": image.secure_url
    }
  `);

  // Fetch portfolio categories for the grid
  const portfolioItems = await client.fetch(`
    *[_type == "portfolio"] | order(order asc) {
      _id,
      category,
      "slug": slug.current,
      "imageUrl": image.secure_url
    }
  `);

  // Capas dos projetos para as fotos flutuantes da abertura
  const heroPhotos = await client.fetch(`
    *[_type == "project" && defined(coverImage.secure_url)] | order(order asc)[0...8] {
      title,
      "slug": slug.current,
      "imageUrl": coverImage.secure_url
    }
  `);

  return (
    <main className="min-h-screen">
      <Preloader />
      <Navbar />
      {HERO_VARIANT === "visor" ? (
        <HeroVisor photos={heroPhotos} />
      ) : HERO_VARIANT === "rastro" ? (
        <HeroRastro photos={heroPhotos} />
      ) : (
        <Hero photos={heroPhotos} />
      )}
      <section aria-label="Serviços" className="force-dark-section bg-[#14250A] text-[#F8F6E5] py-5 md:py-7 font-classic italic font-light text-2xl md:text-4xl tracking-wide">
        <Marquee items={["Fotografia corporativa", "Casamentos", "Eventos", "Retratos executivos", "Vídeo institucional"]} />
      </section>
      <PortfolioSections portfolioItems={portfolioItems} />
      <AboutSection />
      <TestimonialsSection testimonials={testimonials} />
      <ContactSection />
      <BackToTop />
      <Footer />
    </main>
  );
}
