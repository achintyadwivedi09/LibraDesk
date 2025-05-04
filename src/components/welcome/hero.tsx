import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { BookOpenCheck } from "lucide-react";

export function WelcomeHero() {
  return (
    <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-gradient-to-br from-accent/50 via-background to-background">
      <div className="container px-4 md:px-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
          <div className="flex flex-col justify-center space-y-4">
            <div className="space-y-2">
               <div className="inline-block rounded-lg bg-secondary px-3 py-1 text-sm text-secondary-foreground mb-2">
                <BookOpenCheck className="inline-block w-4 h-4 mr-1" />
                LibraDesk
               </div>
              <h1 className="text-3xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none bg-clip-text text-transparent bg-gradient-to-r from-primary to-teal-600">
                Empowering Smart Libraries
              </h1>
              <p className="max-w-[600px] text-muted-foreground md:text-xl">
                Manage your library with ease. Streamline book tracking, user management, loans, and more with our intuitive platform.
              </p>
            </div>
            <div className="flex flex-col gap-2 min-[400px]:flex-row">
              {/* Removed Login Buttons */}
              {/* <Button asChild size="lg" className="shadow-md hover:shadow-lg transition-shadow duration-300 ease-in-out">
                <Link href="/admin/login">Admin Login</Link>
              </Button>
              <Button asChild size="lg" variant="secondary" className="shadow-md hover:shadow-lg transition-shadow duration-300 ease-in-out">
                <Link href="/user/login">User Login</Link>
              </Button> */}
               <Button asChild size="lg" className="shadow-md hover:shadow-lg transition-shadow duration-300 ease-in-out">
                 <Link href="/admin/dashboard">Go to Admin Dashboard</Link>
               </Button>
               <Button asChild size="lg" variant="secondary" className="shadow-md hover:shadow-lg transition-shadow duration-300 ease-in-out">
                 <Link href="/user/dashboard">Go to User Dashboard</Link>
               </Button>
            </div>
          </div>
           <Image
            src="https://picsum.photos/seed/libraryHero/600/400"
            width="600"
            height="400"
            alt="Hero Library Illustration"
            data-ai-hint="modern library illustration"
            className="mx-auto aspect-video overflow-hidden rounded-xl object-cover sm:w-full lg:order-last lg:aspect-square shadow-lg animate-fade-in"
             style={{ animationDelay: '0.5s', animationFillMode: 'backwards' }}
          />
        </div>
      </div>
    </section>
  );
}

// Add fade-in animation to globals.css if it doesn't exist
/*
@keyframes fade-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fade-in {
  animation: fade-in 0.8s ease-out forwards;
}
*/
// Ensure globals.css has the fade-in keyframes and class
