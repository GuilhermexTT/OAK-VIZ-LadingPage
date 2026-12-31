import Navbar from "@/components/Navbar"; // Updated: 2024-05-08 21:07
import HeroVisor from "@/components/HeroVisor";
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

  // Capas dos projetos que passam no visor da abertura
  const heroPhotos = await client.fetch(`
    *[_type == "project" && defined(coverImage.secure_url)] | order(order asc)[0...24] {
      title,
      category,
      "slug": slug.current,
      "imageUrl": coverImage.secure_url,
      "frames": gallery[0...4].secure_url
    }
  `);

  return (
    <main className="min-h-screen">
      <Preloader />
      <Navbar />
      <HeroVisor photos={heroPhotos} />
      <section aria-label="Serviços" className="force-dark-section bg-[#14250A] text-[#F8F6E5] py-5 md:py-7 font-classic italic font-light text-2xl md:text-4xl tracking-wide">
        <Marquee baseVelocity={-0.35} items={["Fotografia corporativa", "Casamentos", "Eventos", "Retratos executivos", "Vídeo institucional"]} />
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
