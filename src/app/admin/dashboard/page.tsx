'use server'; // Fetch data on the server

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Book, Library, AlertTriangle, MessageSquareQuote, Activity, DatabaseZap } from "lucide-react";
import AdminLayout from '@/app/admin/layout'; // Import the layout
import { query } from '@/lib/db'; // Import query function
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"; // Import Alert components

interface DashboardSummary {
  totalBooks: number;
  activeUsers: number;
  currentLoans: number;
  overdueItems: number;
  totalFeedback: number;
  error?: string; // Add an optional error field
}


// Data fetching function
async function getDashboardSummary(): Promise<DashboardSummary> {
  try {
    // Check DB connection before running parallel queries
    // A simple query to test connection
    await query('SELECT 1');

    const [totalBooksResult, activeUsersResult, currentLoansResult, overdueLoansResult, feedbackCountResult] = await Promise.all([
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Books'),
      // Define "active" users (e.g., logged in recently, or just total users for now)
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Users WHERE Role = "user"'), // Example: Count all non-admin users
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Loans WHERE Status = "borrowed" OR Status = "overdue"'),
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Loans WHERE Status = "overdue" OR (Status != "returned" AND DueDate < CURDATE())'), // More accurate overdue check
      query<{ count: number }[]>('SELECT COUNT(*) as count FROM Feedback'),
    ]);

    // Safely access counts, defaulting to 0
    const totalBooks = totalBooksResult?.[0]?.count ?? 0;
    const activeUsers = activeUsersResult?.[0]?.count ?? 0;
    const currentLoans = currentLoansResult?.[0]?.count ?? 0;
    const overdueItems = overdueLoansResult?.[0]?.count ?? 0;
    const totalFeedback = feedbackCountResult?.[0]?.count ?? 0;


    return {
      totalBooks,
      activeUsers,
      currentLoans,
      overdueItems, // Renamed from overduePenalties for clarity
      totalFeedback,
    };
  } catch (error: any) {
    console.error("Failed to fetch dashboard summary:", error);
    // Return default values and the error message
    return {
      totalBooks: 0,
      activeUsers: 0,
      currentLoans: 0,
      overdueItems: 0,
      totalFeedback: 0,
      error: error.message || "An unknown error occurred while fetching dashboard data.",
    };
  }
}


export default async function AdminDashboardPage() {
  const summaryData = await getDashboardSummary();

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


            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"> {/* Adjusted grid */}
                <Link href="/admin/books">
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Books</CardTitle>
                            <Book className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{summaryData.totalBooks.toLocaleString()}</div>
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
                        </CardContent>
                    </Card>
                </Link>
                 {/* Link Loans card if/when Loans management page exists */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Current Loans</CardTitle>
                        <Library className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{summaryData.currentLoans.toLocaleString()}</div>
                    </CardContent>
                </Card>
                 {/* Link Overdue card if/when Loans management page exists */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Overdue Items</CardTitle>
                        <AlertTriangle className={`h-4 w-4 ${summaryData.overdueItems > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${summaryData.overdueItems > 0 ? 'text-destructive' : ''}`}>{summaryData.overdueItems.toLocaleString()}</div>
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
                        </CardContent>
                    </Card>
                 </Link>
            </div>

            {/* Placeholder for more dashboard components like charts or recent activity */}
             <div className="grid gap-4 md:grid-cols-2 mt-6">
                 <Card>
                     <CardHeader>
                         <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5"/>Recent Activity</CardTitle>
                     </CardHeader>
                     <CardContent>
                         <p className="text-muted-foreground">Recent activity feed coming soon...</p>
                         {/* Map recent logs/actions here */}
                     </CardContent>
                 </Card>
                  <Card>
                     <CardHeader>
                         <CardTitle>System Overview</CardTitle>
                     </CardHeader>
                     <CardContent>
                         <p className="text-muted-foreground">Charts and graphs coming soon...</p>
                         {/* Add Chart components here */}
                     </CardContent>
                 </Card>
            </div>
        </div>
    </AdminLayout>
  );
}
