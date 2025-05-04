// src/app/user/dashboard/page.tsx
'use server'; // Fetch data on the server

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookHeart, BookUp, History, Settings, AlertTriangle, Search, Star, Bookmark, MessageSquareQuote } from "lucide-react";
import UserLayout from '@/app/user/layout';
import { query } from '@/lib/db';
import Link from "next/link";
import { isValid, format, differenceInDays, isPast } from 'date-fns';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Data fetching function for user-specific summary
async function getUserDashboardSummary(userId: number): Promise<{
    currentLoans: number;
    activeReservations: number;
    loanHistoryCount: number;
    overdueItems: number; // Keep the field but it will be 0 if DueDate is missing
    wishlistCount: number;
    error?: string;
    warning?: string; // Add a warning field for non-critical issues
}> {
   if (isNaN(userId) || userId <= 0) {
       return { currentLoans: 0, activeReservations: 0, loanHistoryCount: 0, overdueItems: 0, wishlistCount: 0, error: "Invalid user ID." };
   }
  let warningMessage: string | undefined = undefined;
  try {
    // IMPORTANT: Check DB connection first (optional but good practice)
    // await query('SELECT 1');

    // --- Fetch Loans ---
    // Modified query to remove DueDate selection due to schema mismatch error
    const loans = await query<( { LoanID: number, ReturnDate: string | Date | null } )[]>(
        'SELECT LoanID, ReturnDate FROM loan WHERE UserID = ?', // Removed DueDate
        [userId]
    );

    let currentLoansCount = 0;
    let overdueItemsCount = 0; // Will remain 0 as DueDate is unavailable
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    loans.forEach(loan => {
        const returnDate = loan.ReturnDate ? new Date(loan.ReturnDate) : null;
        // Removed DueDate logic
        // const dueDate = loan.DueDate ? new Date(loan.DueDate) : null; // Removed

        if (!returnDate) { // Not returned
            currentLoansCount++;
            // Overdue calculation relies on DueDate, which is missing. Skip calculation.
            // if (dueDate && isValid(dueDate) && isPast(dueDate)) {
            //     overdueItemsCount++;
            // }
        }
    });

    // Add a warning if DueDate related calculations were skipped
     warningMessage = "Overdue item calculation skipped due to missing 'DueDate' column in the database schema.";
     console.warn(warningMessage); // Log warning on the server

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
      overdueItems: overdueItemsCount, // Will be 0
      wishlistCount,
      error: undefined,
      warning: warningMessage, // Pass the warning to the component
    };
  } catch (error: any) {
    console.error(`Failed to fetch dashboard summary for user ${userId}:`, error.message);
     if (error.code) console.error(`Error Code: ${error.code}`);
     if (error.sqlMessage) console.error(`SQL Message: ${error.sqlMessage}`);

     // Check for other common errors
      if (error.code === 'ER_BAD_FIELD_ERROR' && error.message.includes('DueDate')) {
          const schemaErrorMsg = "Database Schema Mismatch: The 'DueDate' column was not found in the 'loan' table as expected. Overdue calculations are disabled. Please verify the database schema.";
          console.error(schemaErrorMsg);
          return {
            currentLoans: 0, activeReservations: 0, loanHistoryCount: 0, overdueItems: 0, wishlistCount: 0,
            error: schemaErrorMsg
          };
      }

    // Generic error message for other failures
    return {
      currentLoans: 0,
      activeReservations: 0,
      loanHistoryCount: 0,
      overdueItems: 0,
      wishlistCount: 0,
      error: error.message || "Failed to load dashboard data."
    };
  }
}


export default async function UserDashboardPage() {
   // Placeholder for logged-in user ID - Replace with actual auth context/session retrieval
  const loggedInUserId = 1; // << --- !!! REPLACE WITH ACTUAL USER ID !!!

  if (!loggedInUserId) {
       console.error("User ID not found for dashboard.");
        // Use ClientOnly or conditional rendering if UserLayout causes issues when not logged in
        return <UserLayout><p className="p-8 text-center">Please log in to view your dashboard.</p></UserLayout>;
   }


  const userData = await getUserDashboardSummary(loggedInUserId);

    // Handle potential error from data fetching
   if (userData.error && !userData.warning) { // Show critical errors
       return (
           <UserLayout>
                <div className="flex-1 space-y-6 p-4 md:p-8">
                    <h2 className="text-3xl font-bold tracking-tight mb-4">My Dashboard</h2>
                     <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error Loading Dashboard</AlertTitle>
                        <AlertDescription>
                            Could not load dashboard data. {userData.error}
                        </AlertDescription>
                    </Alert>
                     <p className="text-muted-foreground text-center mt-4">Dashboard components cannot be displayed due to a data loading error.</p>
                 </div>
           </UserLayout>
       );
   }

  return (
    <UserLayout> {/* Wrap content in the layout */}
        <div className="flex-1 space-y-6 p-4 md:p-8"> {/* Consistent padding */}
            <h2 className="text-3xl font-bold tracking-tight mb-4">My Dashboard</h2>

             {/* Display Warning if present (e.g., DueDate missing) */}
             {userData.warning && !userData.error && (
                 <Alert variant="default" className="border-yellow-500 bg-yellow-50 text-yellow-800 mb-6">
                    <AlertTriangle className="h-4 w-4 !text-yellow-600" />
                    <AlertTitle>Notice</AlertTitle>
                    <AlertDescription>
                        {userData.warning} Some features might be limited.
                    </AlertDescription>
                </Alert>
            )}

            {/* Overdue Items Alert - Now hidden if overdueItems is always 0 */}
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

    