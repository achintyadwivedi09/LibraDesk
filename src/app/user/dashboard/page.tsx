'use server'; // Fetch data on the server

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookHeart, BookUp, History, Settings, AlertTriangle, Search, Star } from "lucide-react"; // Added Search, Star
import UserLayout from '@/app/user/layout'; // Import the layout
import { query } from '@/lib/db'; // Import query function
import Link from "next/link";

// Data fetching function for user-specific summary
async function getUserDashboardSummary(userId: number) {
   if (isNaN(userId) || userId <= 0) {
       return { currentLoans: 0, activeReservations: 0, loanHistoryCount: 0, overdueItems: 0, wishlistCount: 0 };
   }
  try {
    const [currentLoansResult, activeReservationsResult, loanHistoryResult, overdueLoansResult, wishlistCountResult] = await Promise.all([
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Loans WHERE UserID = ? AND (Status = "borrowed" OR Status = "overdue")', [userId]),
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Reservations WHERE UserID = ? AND (Status = "active" OR Status = "fulfilled")', [userId]), // Include 'fulfilled'
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Loans WHERE UserID = ? AND Status = "returned"', [userId]),
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Loans WHERE UserID = ? AND (Status = "overdue" OR (Status != "returned" AND DueDate < CURDATE()))', [userId]),
       query<{ count: number }[]>('SELECT COUNT(*) as count FROM Wishlist WHERE UserID = ?', [userId]),
    ]);

    const currentLoans = currentLoansResult?.[0]?.count ?? 0;
    const activeReservations = activeReservationsResult?.[0]?.count ?? 0;
    const loanHistoryCount = loanHistoryResult?.[0]?.count ?? 0;
    const overdueItems = overdueLoansResult?.[0]?.count ?? 0;
    const wishlistCount = wishlistCountResult?.[0]?.count ?? 0;

    return {
      currentLoans,
      activeReservations, // Renamed from reservations
      loanHistoryCount, // Renamed from loanHistory
      overdueItems,
      wishlistCount, // Added wishlist count
    };
  } catch (error) {
    console.error(`Failed to fetch dashboard summary for user ${userId}:`, error);
    return {
      currentLoans: 0,
      activeReservations: 0,
      loanHistoryCount: 0,
      overdueItems: 0,
      wishlistCount: 0,
    };
  }
}


export default async function UserDashboardPage() {
   // Placeholder for logged-in user ID - Replace with actual auth context/session retrieval
  const loggedInUserId = 1; // << --- !!! REPLACE WITH ACTUAL USER ID !!!

  if (!loggedInUserId) {
      // Handle not logged in state - redirect or show message
       console.error("User ID not found for dashboard.");
       // return <UserLayout><p className="p-8 text-center">Please log in to view your dashboard.</p></UserLayout>;
   }


  const userData = await getUserDashboardSummary(loggedInUserId);

  return (
    <UserLayout> {/* Wrap content in the layout */}
        <div className="flex-1 space-y-6 p-4 md:p-8"> {/* Consistent padding */}
            <h2 className="text-3xl font-bold tracking-tight mb-4">My Dashboard</h2>

            {/* Overdue Items Alert */}
            {userData.overdueItems > 0 && (
                <Link href="/user/loans">
                    <div className="mb-6 p-4 bg-destructive/10 border border-destructive text-destructive rounded-md flex items-center gap-3 hover:bg-destructive/20 transition-colors cursor-pointer">
                        <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                        <p>You have <strong>{userData.overdueItems} overdue item(s)</strong>. Please return them soon to avoid penalties.</p>
                         <span className="ml-auto text-xs font-medium">View Loans &rarr;</span>
                    </div>
                </Link>
            )}

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"> {/* Adjusted grid */}
                <Link href="/user/loans">
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Currently Borrowed</CardTitle>
                            <BookHeart className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{userData.currentLoans}</div>
                            <p className="text-xs text-muted-foreground">View Details</p>
                        </CardContent>
                    </Card>
                </Link>
                <Link href="/user/reservations">
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">My Reservations</CardTitle>
                            <Bookmark className="h-4 w-4 text-muted-foreground" /> {/* Changed icon */}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{userData.activeReservations}</div>
                            <p className="text-xs text-muted-foreground">Manage Reservations</p>
                        </CardContent>
                    </Card>
                </Link>
                 <Link href="/user/loans"> {/* Link to loans page where history is shown */}
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Loan History</CardTitle>
                            <History className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{userData.loanHistoryCount}</div>
                            <p className="text-xs text-muted-foreground">View History</p>
                        </CardContent>
                    </Card>
                </Link>
                 <Link href="/user/wishlist">
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">My Wishlist</CardTitle>
                            <Star className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{userData.wishlistCount}</div>
                            <p className="text-xs text-muted-foreground">Manage Wishlist</p>
                        </CardContent>
                    </Card>
                </Link>
                 <Link href="/user/profile">
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Account Settings</CardTitle>
                            <Settings className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            {/* Display username or placeholder */}
                            <div className="text-lg font-semibold truncate">-</div>
                            <p className="text-xs text-muted-foreground">Manage Account</p>
                        </CardContent>
                    </Card>
                 </Link>
            </div>

            {/* Quick Actions Section */}
            <div className="mt-8">
                <h3 className="text-xl font-semibold mb-4">Quick Actions</h3>
                <div className="flex flex-wrap gap-4">
                    <Link href="/books/search" className="text-primary hover:underline flex items-center gap-1">
                        <Search className="h-4 w-4"/> Search Books
                    </Link>
                    <Link href="/user/loans" className="text-primary hover:underline flex items-center gap-1">
                         <BookUp className="h-4 w-4"/> View My Loans
                    </Link>
                    <Link href="/feedback" className="text-primary hover:underline flex items-center gap-1">
                         <MessageSquareQuote className="h-4 w-4"/> Submit Feedback
                    </Link>
                    {/* Add more relevant quick links */}
                </div>
            </div>
        </div>
    </UserLayout>
  );
}

// Import missing icons
import { Bookmark, MessageSquareQuote } from "lucide-react";
