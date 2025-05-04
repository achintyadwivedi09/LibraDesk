'use client'; // Sidebar requires client-side hooks

import * as React from "react";
import Link from "next/link";
import { usePathname } from 'next/navigation'; // To highlight active link
import {
  Book,
  Users,
  LayoutDashboard,
  MessageSquareQuote,
  LogOut,
  BookOpenCheck,
  Settings, // Added Settings icon
  UserCircle, // Added Author icon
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
  SidebarGroup,
  SidebarGroupLabel,
} from "@/components/ui/sidebar"; // Assuming sidebar components are here
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator"; // Import Separator
import { logoutAction } from "@/app/actions/auth-actions"; // Import the logout action

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
   const pathname = usePathname(); // Get current path

   // Helper to check if a link is active
   const isActive = (href: string) => pathname === href || (href !== '/admin/dashboard' && pathname.startsWith(href));

   const handleLogout = async () => {
       await logoutAction();
   };

  return (
    <SidebarProvider defaultOpen={true}>
      <Sidebar side="left" collapsible="icon">
        <SidebarHeader>
             {/* Icon-only view */}
             <Link href="/admin/dashboard" className="hidden group-data-[collapsible=icon]:flex justify-center items-center py-2" aria-label="Dashboard">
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
              <Link href="/admin/dashboard" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/admin/dashboard')} tooltip="Dashboard">
                    <LayoutDashboard />
                    <span>Dashboard</span>
                 </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
             <SidebarMenuItem>
               <Link href="/admin/books" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/admin/books')} tooltip="Books">
                    <Book />
                    <span>Books</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
             <SidebarMenuItem>
               <Link href="/admin/authors" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/admin/authors')} tooltip="Authors">
                    <UserCircle />
                    <span>Authors</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
             <SidebarMenuItem>
               <Link href="/admin/users" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/admin/users')} tooltip="Users">
                    <Users />
                    <span>Users</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
            {/* Add Loans Management Link later */}
            {/* <SidebarMenuItem>
               <Link href="/admin/loans" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/admin/loans')} tooltip="Loans">
                    <ListChecks />
                    <span>Loans</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem> */}
             <SidebarMenuItem>
               <Link href="/admin/feedback" passHref legacyBehavior>
                 <SidebarMenuButton isActive={isActive('/admin/feedback')} tooltip="Feedback">
                    <MessageSquareQuote />
                    <span>Feedback</span>
                 </SidebarMenuButton>
                </Link>
            </SidebarMenuItem>
            {/* Optional Separator */}
             <Separator className="my-2 bg-sidebar-border group-data-[collapsible=icon]:hidden"/>

              {/* Optional Settings Group */}
              {/* <SidebarGroup className="group-data-[collapsible=icon]:hidden">
                    <SidebarGroupLabel>Settings</SidebarGroupLabel>
                    <SidebarMenuItem>
                       <Link href="/admin/settings/general" passHref legacyBehavior>
                           <SidebarMenuButton isActive={isActive('/admin/settings/general')}>
                               <Settings /> <span>General</span>
                           </SidebarMenuButton>
                       </Link>
                    </SidebarMenuItem>
                 </SidebarGroup> */}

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
