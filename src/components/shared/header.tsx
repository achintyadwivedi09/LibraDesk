import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BookOpenCheck, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <Link href="/" className="mr-6 flex items-center space-x-2" prefetch={false}>
          <BookOpenCheck className="h-6 w-6 text-primary" />
          <span className="font-bold sm:inline-block">LibraDesk</span>
        </Link>
        <nav className="hidden flex-1 items-center space-x-4 md:flex">
          {/* Optional Desktop Nav Links */}
          {/* <Link href="#about" className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary" prefetch={false}>About</Link> */}
          {/* <Link href="#help" className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary" prefetch={false}>Help</Link> */}
          <Link href="#contact" className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary" prefetch={false}>Contact</Link>
        </nav>
        <div className="flex flex-1 items-center justify-end space-x-2 md:space-x-4">
           {/* Removed Login Buttons */}
           {/* <Button asChild variant="ghost" size="sm" className="hidden md:inline-flex">
             <Link href="/admin/login">Admin Login</Link>
           </Button>
           <Button asChild size="sm" className="hidden md:inline-flex">
             <Link href="/user/login">User Login</Link>
           </Button> */}

          {/* Mobile Menu */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <div className="grid gap-4 py-6">
                <Link href="/" className="flex items-center space-x-2 font-bold" prefetch={false}>
                  <BookOpenCheck className="h-6 w-6 text-primary" />
                  <span>LibraDesk</span>
                </Link>
                {/* <Link href="#about" className="flex w-full items-center py-2 text-lg font-semibold" prefetch={false}>About</Link> */}
                {/* <Link href="#help" className="flex w-full items-center py-2 text-lg font-semibold" prefetch={false}>Help</Link> */}
                <Link href="#contact" className="flex w-full items-center py-2 text-lg font-semibold" prefetch={false}>Contact</Link>
                {/* Removed Login buttons from mobile menu */}
                {/* <div className="flex flex-col gap-2 pt-4">
                    <Button asChild variant="outline">
                        <Link href="/admin/login">Admin Login</Link>
                    </Button>
                    <Button asChild>
                        <Link href="/user/login">User Login</Link>
                    </Button>
                </div> */}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
