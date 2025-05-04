'use server'; // Fetch data on the server

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Book, Library, AlertTriangle, MessageSquareQuote, Activity, DatabaseZap, UserCircle, BookCheck, BookX } from "lucide-react"; // Added UserCircle, BookCheck, BookX
import AdminLayout from '@/app/admin/layout'; // Import the layout
import { query } from '@/lib/db'; // Import query function
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert components
import type { Loan, Book as BookType, User } from '@/types'; // Import types
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format, differenceInDays, isPast } from 'date-fns'; // Added isPast

interface DashboardSummary {
  totalBooks: number;       // Total unique book titles
  availableBooks: number;   // Total physical copies currently available
  activeUsers: number;      // Total registered users (non-admin)
  totalAuthors: number;     // Total authors
  currentLoans: number;     // Loans not yet returned
  overdueItems: number;     // Loans not returned AND past due date
  totalFeedback: number;    // Total feedback entries
  error?: string;           // Optional error field
}

// Adjusted interface to match schema (Username -> Name)
interface OverdueLoanDetails extends Loan {
  BookTitle: string;
  UserName: string; // Matches User.Name
  DaysOverdue: number;
}


// Data fetching function - Updated for Schema
async function getDashboardSummary(): Promise<{ summary: DashboardSummary; overdueLoans: OverdueLoanDetails[] }> {
  let summary: DashboardSummary = {
    totalBooks: 0,
    availableBooks: 0,
    activeUsers: 0,
    totalAuthors: 0,
    currentLoans: 0,
    overdueItems: 0,
    totalFeedback: 0,
  };
  let overdueLoansDetailed: OverdueLoanDetails[] = [];

  try {
    // Check DB connection before running parallel queries
    await query('SELECT 1');

    // Use correct table names from schema
    const [
      totalBookTitlesResult, // Count distinct book titles
      totalBookCopiesResult, // Sum of TotalCopies from 'book' table
      usersResult,           // Count users from 'user' table
      totalAuthorsResult,    // Count authors from 'author' table
      allLoansResult,        // Fetch all loans to calculate current/overdue
      feedbackCountResult    // Count feedback from 'feedback' table
    ] = await Promise.all([
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM book'),
      query<{ sum: number | null }[]>('SELECT SUM(TotalCopies) as sum FROM book'),
      // Assuming 'user' table has roles or needs filtering - schema shows only user details, no explicit role.
      // If all entries in 'user' table are considered active users:
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM user'),
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM author'),
      // Fetch necessary loan details to calculate current/overdue and get details for overdue list
      query<(Loan & { BookTitle: string; UserName: string })[]>(`
        SELECT l.*, b.Title as BookTitle, u.Name as UserName
        FROM loan l
        JOIN book b ON l.BookID = b.BookID
        JOIN user u ON l.UserID = u.UserId
        ORDER BY l.DueDate ASC
      `), // Fetch all loans first
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM feedback'),
    ]);

    // --- Calculate Summary Stats ---
    summary.totalBooks = totalBookTitlesResult?.[0]?.count ?? 0;
    summary.activeUsers = usersResult?.[0]?.count ?? 0;
    summary.totalAuthors = totalAuthorsResult?.[0]?.count ?? 0;
    summary.totalFeedback = feedbackCountResult?.[0]?.count ?? 0;

    // Calculate current loans, overdue items, and available books from allLoansResult
    let currentLoansCount = 0;
    let overdueItemsCount = 0;
    let borrowedCopiesCount = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0); // For date comparison

    allLoansResult.forEach(loan => {
       loan.DueDate = new Date(loan.DueDate); // Ensure DueDate is Date object

      if (!loan.ReturnDate) { // Loan is currently out
        currentLoansCount++;
        borrowedCopiesCount++;
        if (isPast(loan.DueDate)) { // Check if overdue
          overdueItemsCount++;
          // Add to detailed list for display
           overdueLoansDetailed.push({
              ...loan,
              IssueDate: new Date(loan.IssueDate), // Ensure IssueDate is Date object
              ReturnDate: loan.ReturnDate ? new Date(loan.ReturnDate) : null,
              DaysOverdue: differenceInDays(today, loan.DueDate) // Calculate days overdue
           });
        }
      }
    });

    summary.currentLoans = currentLoansCount;
    summary.overdueItems = overdueItemsCount;

    // Calculate available physical book copies
    const totalPhysicalCopies = totalBookCopiesResult?.[0]?.sum ?? 0;
    summary.availableBooks = totalPhysicalCopies - borrowedCopiesCount;
    if (summary.availableBooks < 0) summary.availableBooks = 0; // Cannot be negative


    return { summary, overdueLoans: overdueLoansDetailed };

  } catch (error: any) {
    console.error("Failed to fetch dashboard summary:", error);
    summary.error = error.message || "An unknown error occurred while fetching dashboard data.";
    return { summary, overdueLoans: [] };
  }
}


export default async function AdminDashboardPage() {
  const { summary: summaryData, overdueLoans } = await getDashboardSummary();

  return (
    <AdminLayout> {/* Wrap content in the layout */}
        <div className="flex-1 space-y-6 p-4 md:p-8"> {/* Use consistent padding */}
            <h2 className="text-3xl font-bold tracking-tight">Admin Dashboard</h2>

             {/* Display error message if fetching failed */}
            {summaryData.error && (
                 <Alert variant="destructive">
                    <DatabaseZap className="h-4 w-4" />
                    <AlertTitle>Data Fetching Error</AlertTitle> {/* More general title */}
                    <AlertDescription>
                        Could not load all dashboard data. Some values might be zero or missing.
                        <br />
                        {/* Only show detailed error in development or specific admin roles */}
                        {process.env.NODE_ENV === 'development' && (
                             <span className="text-xs font-mono mt-1 block">Details: {summaryData.error}</span>
                        )}
                    </AlertDescription>
                </Alert>
            )}


            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"> {/* Adjusted grid for 4 items */}
                <Link href="/admin/books">
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Books (Titles)</CardTitle>
                            <Book className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{summaryData.totalBooks.toLocaleString()}</div>
                             <p className="text-xs text-muted-foreground">Total unique book titles</p>
                        </CardContent>
                    </Card>
                </Link>
                 <Link href="/admin/books">
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Available Copies</CardTitle>
                            <BookCheck className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{summaryData.availableBooks.toLocaleString()}</div>
                            <p className="text-xs text-muted-foreground">Copies currently available across all titles</p>
                        </CardContent>
                    </Card>
                </Link>
                <Link href="/admin/authors"> {/* Link to Authors page */}
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Authors</CardTitle>
                            <UserCircle className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{summaryData.totalAuthors.toLocaleString()}</div>
                            <p className="text-xs text-muted-foreground">Manage Authors</p>
                        </CardContent>
                    </Card>
                </Link>
                <Link href="/admin/users">
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Registered Users</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{summaryData.activeUsers.toLocaleString()}</div>
                             <p className="text-xs text-muted-foreground">Manage Users</p>
                        </CardContent>
                    </Card>
                </Link>
                 {/* Link Loans card if/when Loans management page exists */}
                <Card> {/* Consider linking this if Loan Management page is created */}
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Current Loans</CardTitle>
                        <Library className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summaryData.currentLoans.toLocaleString()}</div>
                         <p className="text-xs text-muted-foreground">Books currently borrowed</p>
                    </CardContent>
                </Card>
                 {/* Link Overdue card if/when Loans management page exists */}
                 {/* TODO: Add link to /admin/loans or similar */}
                <Card className={summaryData.overdueItems > 0 ? "border-destructive" : ""}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Overdue Items</CardTitle>
                        <AlertTriangle className={`h-4 w-4 ${summaryData.overdueItems > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${summaryData.overdueItems > 0 ? 'text-destructive' : ''}`}>{summaryData.overdueItems.toLocaleString()}</div>
                         <p className="text-xs text-muted-foreground">See details below</p>
                    </CardContent>
                </Card>
                 <Link href="/admin/feedback">
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Feedback Count</CardTitle>
                            <MessageSquareQuote className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{summaryData.totalFeedback.toLocaleString()}</div>
                            <p className="text-xs text-muted-foreground">View Feedback</p>
                        </CardContent>
                    </Card>
                 </Link>
                 {/* Placeholder for future card like System Health or Notifications */}
                 <Card>
                     <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                         <CardTitle className="text-sm font-medium">System Overview</CardTitle>
                          <Activity className="h-4 w-4 text-muted-foreground" />
                     </CardHeader>
                     <CardContent>
                         {/* Basic check */}
                         <div className={`text-lg font-bold ${summaryData.error ? 'text-destructive' : 'text-green-600'}`}>
                             {summaryData.error ? 'Error' : 'Healthy'}
                          </div>
                         <p className="text-xs text-muted-foreground">Basic status check</p>
                     </CardContent>
                 </Card>
            </div>

             {/* Overdue Books Table */}
             {overdueLoans.length > 0 && (
                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-destructive">
                            <BookX className="h-5 w-5"/> Overdue Books ({overdueLoans.length})
                        </CardTitle>
                         <CardDescription>List of books currently overdue.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Book Title</TableHead>
                                    <TableHead>User</TableHead>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead>Days Overdue</TableHead>
                                    <TableHead>Fine Amount</TableHead> {/* Display existing fine */}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {overdueLoans.map((loan) => (
                                    <TableRow key={loan.LoanID}>
                                        <TableCell className="font-medium">{loan.BookTitle}</TableCell>
                                        <TableCell>{loan.UserName}</TableCell> {/* Changed from Username */}
                                        <TableCell>{format(loan.DueDate, 'PPP')}</TableCell>
                                        <TableCell>
                                             <Badge variant="destructive">{loan.DaysOverdue} {loan.DaysOverdue === 1 ? 'day' : 'days'}</Badge>
                                        </TableCell>
                                         <TableCell>
                                            {/* Display FineAmount from loan record */}
                                            {loan.FineAmount !== null && loan.FineAmount !== undefined
                                                ? `$${loan.FineAmount.toFixed(2)}`
                                                : <span className="text-muted-foreground">N/A</span>}
                                             {/* Optionally add button to calculate/update fine based on DaysOverdue */}
                                         </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
             )}
             {summaryData.overdueItems === 0 && !summaryData.error && (
                 <Card className="mt-6 bg-green-50 border-green-200">
                     <CardContent className="pt-6">
                         <p className="text-center text-green-700 font-medium">No books are currently overdue.</p>
                     </CardContent>
                 </Card>
             )}

            {/* Placeholder for more dashboard components like charts or recent activity */}
             <div className="grid gap-4 md:grid-cols-2 mt-6">
                 {/* Charts/Activity can be added here later */}
            </div>
        </div>
    </AdminLayout>
  );
}

// Example function to calculate penalty (adjust logic as needed) - Not used directly in table display now
// function calculatePenalty(daysOverdue: number): string {
//     if (daysOverdue <= 0) return "N/A";
//     const penaltyRate = 0.50; // Example: $0.50 per day
//     const penalty = (daysOverdue * penaltyRate).toFixed(2);
//     return `$${penalty}`;
// }
