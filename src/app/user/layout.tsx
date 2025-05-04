'use client'; // Sidebar requires client-side hooks

import * as React from "react";
import Link from "next/link";
import { usePathname } from 'next/navigation'; // To highlight active link
import {
  BookOpenCheck, // App Icon
  LayoutDashboard,
  Search,
  BookUp, // Borrowed / Loans
  Bookmark, // Reservations
  Star, // Wishlist
  MessageSquareQuote, // Feedback
  UserCog, // Profile/Settings
  LogOut,
} from "lucide-react";
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
} from "@/components/ui/sidebar"; // Assuming sidebar components are here
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { logoutAction } from "@/app/actions/auth-actions"; // Import the logout action

export default function UserLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
   const pathname = usePathname(); // Get current path

   // Helper to check if a link is active
   const isActive = (href: string) => pathname === href || (href !== '/user/dashboard' && pathname.startsWith(href));

    const handleLogout = async () => {
       await logoutAction();
   };


  return (
    <SidebarProvider defaultOpen={true}>
      <Sidebar side="left" collapsible="icon">
        <SidebarHeader>
            {/* Icon-only view */}
             <Link href="/user/dashboard" className="hidden group-data-[collapsible=icon]:flex justify-center items-center py-2" aria-label="User Dashboard">
                 <BookOpenCheck className="h-6 w-6 text-sidebar-primary" />
             </Link>
             {/* Expanded view */}
            <div className="flex items-center gap-2 px-2 group-data-[collapsible=icon]:hidden">
                 <Link href="/" className="flex items-center gap-2 font-semibold text-lg" prefetch={false}>
                     <BookOpenCheck className="h-6 w-6 text-sidebar-primary" />
                     <span>LibraDesk</span>
                 </Link>
                  <SidebarTrigger className="ml-auto" />
            </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <Link href="/user/dashboard" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/user/dashboard')} tooltip="Dashboard">
                    <LayoutDashboard />
                    <span>Dashboard</span>
                 </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
             <SidebarMenuItem>
               <Link href="/books/search" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/books/search')} tooltip="Search Books">
                    <Search />
                    <span>Search Books</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
            <Separator className="my-2 bg-sidebar-border group-data-[collapsible=icon]:hidden"/>
             <SidebarMenuItem>
               <Link href="/user/loans" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/user/loans')} tooltip="My Loans">
                    <BookUp />
                    <span>My Loans</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
             <SidebarMenuItem>
               <Link href="/user/reservations" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/user/reservations')} tooltip="My Reservations">
                    <Bookmark />
                    <span>Reservations</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
             <SidebarMenuItem>
               <Link href="/user/wishlist" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/user/wishlist')} tooltip="My Wishlist">
                    <Star />
                    <span>Wishlist</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
             <Separator className="my-2 bg-sidebar-border group-data-[collapsible=icon]:hidden"/>
             <SidebarMenuItem>
               <Link href="/feedback" passHref legacyBehavior> {/* Assuming /feedback is the general feedback page */}
                 <SidebarMenuButton isActive={isActive('/feedback')} tooltip="Submit Feedback">
                    <MessageSquareQuote />
                    <span>Feedback</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
             <SidebarMenuItem>
               <Link href="/user/profile" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/user/profile')} tooltip="My Profile">
                    <UserCog />
                    <span>My Profile</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>

          </SidebarMenu>
        </SidebarContent>

        <SidebarFooter>
           <form action={handleLogout}>
             <Button type="submit" variant="ghost" className="w-full justify-start group-data-[collapsible=icon]:justify-center text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                <LogOut className="group-data-[collapsible=icon]:size-5 size-4 mr-2 group-data-[collapsible=icon]:mr-0" />
                <span className="group-data-[collapsible=icon]:hidden">Logout</span>
             </Button>
           </form>
        </SidebarFooter>
      </Sidebar>

       {/* Main Content Area */}
       <SidebarInset className="bg-secondary/50"> {/* Use inset layout */}
         <main className="flex-1 p-0"> {/* Remove default padding */}
           {children}
         </main>
      </SidebarInset>

    </SidebarProvider>
  );
}
