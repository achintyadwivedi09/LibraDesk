'use server'; // Fetch data on the server

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Book, Library, AlertTriangle, MessageSquareQuote, Activity, DatabaseZap, UserCircle, BookCheck, BookX } from "lucide-react"; // Added UserCircle, BookCheck, BookX
import AdminLayout from '@/app/admin/layout'; // Import the layout
import { query } from '@/lib/db'; // Import query function
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert components
import type { Loan, Book as BookType } from '@/types'; // Import types
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format, differenceInDays } from 'date-fns';

interface DashboardSummary {
  totalBooks: number;
  availableBooks: number; // Added
  activeUsers: number;
  totalAuthors: number; // Added
  currentLoans: number;
  overdueItems: number;
  totalFeedback: number;
  error?: string; // Add an optional error field
}

interface OverdueLoanDetails extends Loan {
  BookTitle: string;
  Username: string;
  DaysOverdue: number;
}


// Data fetching function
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
  let overdueLoans: OverdueLoanDetails[] = [];

  try {
    // Check DB connection before running parallel queries
    await query('SELECT 1');

    const [
      totalBooksResult,
      availableBooksResult,
      activeUsersResult,
      totalAuthorsResult,
      currentLoansResult,
      overdueLoansResult,
      feedbackCountResult
    ] = await Promise.all([
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Books'),
      query<{ sum: number | null }[]>('SELECT SUM(AvailableCopies) as sum FROM Books'), // Sum of available copies
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Users WHERE Role = "user"'), // Example: Count all non-admin users
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Authors'), // Count authors
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Loans WHERE Status = "borrowed" OR Status = "overdue"'),
      // Fetch details for overdue loans
      query<(Loan & { BookTitle: string; Username: string })[]>(`
        SELECT l.*, b.Title as BookTitle, u.Username
        FROM Loans l
        JOIN Books b ON l.BookID = b.BookID
        JOIN Users u ON l.UserID = u.UserID
        WHERE l.Status = 'overdue' OR (l.Status != 'returned' AND l.DueDate < CURDATE())
        ORDER BY l.DueDate ASC
      `),
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Feedback'),
    ]);

    // Safely access counts, defaulting to 0
    summary.totalBooks = totalBooksResult?.[0]?.count ?? 0;
    summary.availableBooks = availableBooksResult?.[0]?.sum ?? 0; // Sum can be null if no books
    summary.activeUsers = activeUsersResult?.[0]?.count ?? 0;
    summary.totalAuthors = totalAuthorsResult?.[0]?.count ?? 0;
    summary.currentLoans = currentLoansResult?.[0]?.count ?? 0;
    summary.overdueItems = overdueLoansResult?.length ?? 0; // Count from the detailed list
    summary.totalFeedback = feedbackCountResult?.[0]?.count ?? 0;

     // Process overdue loans details
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    overdueLoans = overdueLoansResult.map(loan => ({
      ...loan,
      DueDate: new Date(loan.DueDate), // Ensure DueDate is a Date object
      LoanDate: new Date(loan.LoanDate), // Ensure LoanDate is a Date object
      ReturnDate: loan.ReturnDate ? new Date(loan.ReturnDate) : null,
      DaysOverdue: differenceInDays(today, new Date(loan.DueDate)) // Calculate days overdue
    }));


    return { summary, overdueLoans };

  } catch (error: any) {
    console.error("Failed to fetch dashboard summary:", error);
    // Return default values and the error message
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
                    <AlertTitle>Database Connection Error</AlertTitle>
                    <AlertDescription>
                        Could not load dashboard data. Please ensure the database server is running and accessible.
                        <br />
                        <span className="text-xs font-mono mt-1 block">Details: {summaryData.error}</span>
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
                            <p className="text-xs text-muted-foreground">Total copies currently available</p>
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
                <Card> {/* Consider linking this */}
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
                         <div className="text-lg font-bold">Healthy</div>
                         <p className="text-xs text-muted-foreground">Charts & more coming soon</p>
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
                                    {/* <TableHead>Penalty</TableHead> */}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {overdueLoans.map((loan) => (
                                    <TableRow key={loan.LoanID}>
                                        <TableCell className="font-medium">{loan.BookTitle}</TableCell>
                                        <TableCell>{loan.Username}</TableCell>
                                        <TableCell>{format(loan.DueDate, 'PPP')}</TableCell>
                                        <TableCell>
                                             <Badge variant="destructive">{loan.DaysOverdue} {loan.DaysOverdue === 1 ? 'day' : 'days'}</Badge>
                                        </TableCell>
                                         {/* <TableCell>
                                            {calculatePenalty(loan.DaysOverdue)}
                                         </TableCell> */}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
             )}

            {/* Placeholder for more dashboard components like charts or recent activity */}
             <div className="grid gap-4 md:grid-cols-2 mt-6">
                 {/* <Card>
                     <CardHeader>
                         <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5"/>Recent Activity</CardTitle>
                     </CardHeader>
                     <CardContent>
                         <p className="text-muted-foreground">Recent activity feed coming soon...</p>
                     </CardContent>
                 </Card>
                  <Card>
                     <CardHeader>
                         <CardTitle>System Charts</CardTitle>
                     </CardHeader>
                     <CardContent>
                         <p className="text-muted-foreground">Charts and graphs coming soon...</p>
                     </CardContent>
                 </Card> */}
            </div>
        </div>
    </AdminLayout>
  );
}

// Example function to calculate penalty (adjust logic as needed)
function calculatePenalty(daysOverdue: number): string {
    if (daysOverdue <= 0) return "N/A";
    const penaltyRate = 0.50; // Example: $0.50 per day
    const penalty = (daysOverdue * penaltyRate).toFixed(2);
    return `$${penalty}`;
}
