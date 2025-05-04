import { Header } from "@/components/shared/header";
import { Footer } from "@/components/shared/footer";
import { WelcomeHero } from "@/components/welcome/hero";
import { WelcomeContact } from "@/components/welcome/contact";
// import { WelcomeFeatures } from "@/components/welcome/features"; // Optional features section

export default function WelcomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1">
        <WelcomeHero />
        {/* <WelcomeFeatures /> */} {/* Optionally add a features section */}
        <WelcomeContact />
      </main>
      <Footer />
    </div>
  );
}
