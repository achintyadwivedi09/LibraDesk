import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-background border-t py-6 w-full shrink-0 items-center px-4 md:px-6 ">
      <div className="container flex flex-col md:flex-row justify-between items-center gap-2">
        <p className="text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} LibraDesk. All rights reserved.
        </p>
        <nav className="flex gap-4 sm:gap-6">
          <Link href="#" className="text-xs hover:underline underline-offset-4 text-muted-foreground" prefetch={false}>
            Terms of Service
          </Link>
          <Link href="#" className="text-xs hover:underline underline-offset-4 text-muted-foreground" prefetch={false}>
            Privacy Policy
          </Link>
           <Link href="#contact" className="text-xs hover:underline underline-offset-4 text-muted-foreground" prefetch={false}>
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}
