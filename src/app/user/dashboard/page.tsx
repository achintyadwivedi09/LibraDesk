'use server'; // Fetch data on the server

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookHeart, BookUp, History, Settings, AlertTriangle, Search, Star, Bookmark, MessageSquareQuote } from "lucide-react";
import UserLayout from '@/app/user/layout';
import { query } from '@/lib/db';
import Link from "next/link";
import { isPast, isValid, format, differenceInDays } from 'date-fns'; // Ensure differenceInDays is imported

// Data fetching function for user-specific summary
async function getUserDashboardSummary(userId: number): Promise<{
    currentLoans: number;
    activeReservations: number;
    loanHistoryCount: number;
    overdueItems: number;
    wishlistCount: number;
    error?: string; // Added error field
}> {
   if (isNaN(userId) || userId <= 0) {
       return { currentLoans: 0, activeReservations: 0, loanHistoryCount: 0, overdueItems: 0, wishlistCount: 0, error: "Invalid user ID." };
   }
  try {
    // IMPORTANT: Check DB connection first (optional but good practice)
    // await query('SELECT 1');

    // --- Fetch Loans ---
    // Check if the 'loan' table and 'DueDate' column exist in the connected database.
    // The error "ER_BAD_FIELD_ERROR: Unknown column 'l.DueDate'" suggests a mismatch
    // between the code/expected schema and the actual database schema.
    // Verify the 'loan' table structure in your live database using `DESCRIBE loan;`
    const loans = await query<( { LoanID: number, ReturnDate: string | Date | null, DueDate: string | Date } )[]>(
        'SELECT LoanID, ReturnDate, DueDate FROM loan WHERE UserID = ?', // Correct query based on provided schema
        [userId]
    );

    let currentLoansCount = 0;
    let overdueItemsCount = 0;
    const today = new Date(); // Get today's date once for comparison
    today.setHours(0, 0, 0, 0); // Set time to midnight for accurate date comparison

    loans.forEach(loan => {
        const returnDate = loan.ReturnDate ? new Date(loan.ReturnDate) : null;
        // Ensure DueDate is treated as a Date object
        const dueDate = loan.DueDate ? new Date(loan.DueDate) : null;

        if (!returnDate) { // Not returned
            currentLoansCount++;
            // Check if DueDate is valid and in the past
            if (dueDate && isValid(dueDate) && isPast(dueDate)) {
                overdueItemsCount++;
            }
        }
    });

    // --- Fetch Reservations ---
    const activeReservationsResult = await query<{ count: number }[]>('SELECT COUNT(*) as count FROM reservation WHERE UserID = ? AND Status = "Pending"', [userId]);

    // --- Fetch Loan History Count ---
    const loanHistoryResult = await query<{ count: number }[]>('SELECT COUNT(LoanID) as count FROM loan WHERE UserID = ? AND ReturnDate IS NOT NULL', [userId]);

    // --- Fetch Wishlist Count ---
    const wishlistCountResult = await query<{ count: number }[]>('SELECT COUNT(*) as count FROM wishlist WHERE UserID = ?', [userId]);


    const activeReservations = activeReservationsResult?.[0]?.count ?? 0;
    const loanHistoryCount = loanHistoryResult?.[0]?.count ?? 0;
    const wishlistCount = wishlistCountResult?.[0]?.count ?? 0;

    return {
      currentLoans: currentLoansCount,
      activeReservations,
      loanHistoryCount,
      overdueItems: overdueItemsCount,
      wishlistCount,
      error: undefined, // Explicitly set error to undefined on success
    };
  } catch (error: any) {
    console.error(`Failed to fetch dashboard summary for user ${userId}:`, error.message);
    // Log specific MySQL errors if available
     if (error.code) console.error(`Error Code: ${error.code}`);
     if (error.sqlMessage) console.error(`SQL Message: ${error.sqlMessage}`);

     // Check for the specific error reported by the user
     if (error.code === 'ER_BAD_FIELD_ERROR' && error.message.includes('DueDate')) {
         console.error("Database Schema Mismatch: The 'DueDate' column was not found in the 'loan' table as expected. Please verify the database schema.");
         return {
           currentLoans: 0, activeReservations: 0, loanHistoryCount: 0, overdueItems: 0, wishlistCount: 0,
           error: "Failed to load loan data due to a database schema issue (Missing 'DueDate'). Please contact support."
         };
     }

    // Generic error message for other failures
    return {
      currentLoans: 0,
      activeReservations: 0,
      loanHistoryCount: 0,
      overdueItems: 0,
      wishlistCount: 0,
      error: error.message || "Failed to load dashboard data." // Return the specific error message
    };
  }
}


export default async function UserDashboardPage() {
   // Placeholder for logged-in user ID - Replace with actual auth context/session retrieval
  const loggedInUserId = 1; // << --- !!! REPLACE WITH ACTUAL USER ID !!!

  if (!loggedInUserId) {
       console.error("User ID not found for dashboard.");
        return <UserLayout><p className="p-8 text-center">Please log in to view your dashboard.</p></UserLayout>;
   }


  const userData = await getUserDashboardSummary(loggedInUserId);

    // Handle potential error from data fetching
   if (userData.error) {
       return (
           <UserLayout>
                <div className="flex-1 space-y-6 p-4 md:p-8">
                    <h2 className="text-3xl font-bold tracking-tight mb-4">My Dashboard</h2>
                    <div className="p-4 mb-6 bg-destructive/10 border border-destructive text-destructive rounded-md flex items-center gap-3">
                        <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                         <p><strong>Error:</strong> Could not load dashboard data. {userData.error}</p>
                    </div>
                     {/* Optionally show disabled cards or a simpler message */}
                     <p className="text-muted-foreground text-center">Dashboard components cannot be displayed due to a data loading error.</p>
                 </div>
           </UserLayout>
       );
   }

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
