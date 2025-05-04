// Placeholder for User Dashboard - requires layout and data fetching
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookHeart, BookUp, History, Settings } from "lucide-react";
import Link from "next/link";
// Import shared User Layout if created later
// import UserLayout from '@/components/layouts/user-layout';

// Dummy data - replace with actual data fetching for the logged-in user
const userData = {
  currentLoans: 3,
  reservations: 1,
  loanHistory: 15,
  overdueItems: 0,
};

export default function UserDashboardPage() {
  return (
    // <UserLayout> // Wrap with UserLayout when available
    <div className="flex-1 space-y-4 p-8 pt-6">
      <h2 className="text-3xl font-bold tracking-tight mb-6">My Dashboard</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Currently Borrowed</CardTitle>
            <BookHeart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userData.currentLoans}</div>
            <Link href="/user/loans" className="text-xs text-muted-foreground hover:text-primary">View Details</Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">My Reservations</CardTitle>
            <BookUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userData.reservations}</div>
             <Link href="/user/reservations" className="text-xs text-muted-foreground hover:text-primary">Manage Reservations</Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Loan History</CardTitle>
            <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userData.loanHistory}</div>
             <Link href="/user/history" className="text-xs text-muted-foreground hover:text-primary">View History</Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Account Settings</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
             <div className="text-2xl font-bold">-</div> {/* Placeholder or add relevant info */}
             <Link href="/user/settings" className="text-xs text-muted-foreground hover:text-primary">Manage Account</Link>
          </CardContent>
        </Card>
      </div>
       {userData.overdueItems > 0 && (
            <div className="mt-6 p-4 bg-destructive/10 border border-destructive text-destructive rounded-md flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                <p>You have {userData.overdueItems} overdue item(s). Please return them soon.</p>
            </div>
        )}
      <div className="mt-8">
        <h3 className="text-xl font-semibold mb-4">Quick Actions</h3>
        {/* Add links or buttons for common user actions */}
        <div className="flex gap-4">
            <Link href="/books/search" className="text-primary hover:underline">Search Books</Link>
            {/* Add more quick links */}
        </div>
      </div>
    </div>
    // </UserLayout>
  );
}

// Need to import AlertTriangle if used
import { AlertTriangle } from "lucide-react";

