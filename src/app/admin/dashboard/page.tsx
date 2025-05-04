// Placeholder for Admin Dashboard - requires layout and data fetching
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Book, Library, AlertTriangle } from "lucide-react";
// Import shared Admin Layout if created later
// import AdminLayout from '@/components/layouts/admin-layout';

// Dummy data - replace with actual data fetching
const summaryData = {
  totalBooks: 1250,
  activeUsers: 345,
  currentLoans: 180,
  overduePenalties: 15,
};

export default function AdminDashboardPage() {
  return (
    // <AdminLayout> // Wrap with AdminLayout when available
    <div className="flex-1 space-y-4 p-8 pt-6">
        <h2 className="text-3xl font-bold tracking-tight mb-6">Admin Dashboard</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Books</CardTitle>
                <Book className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{summaryData.totalBooks.toLocaleString()}</div>
                {/* <p className="text-xs text-muted-foreground">+20.1% from last month</p> */}
            </CardContent>
            </Card>
            <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{summaryData.activeUsers.toLocaleString()}</div>
                {/* <p className="text-xs text-muted-foreground">+180.1% from last month</p> */}
            </CardContent>
            </Card>
            <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Current Loans</CardTitle>
                <Library className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{summaryData.currentLoans.toLocaleString()}</div>
                {/* <p className="text-xs text-muted-foreground">+19% from last month</p> */}
            </CardContent>
            </Card>
            <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overdue Items</CardTitle>
                <AlertTriangle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold text-destructive">{summaryData.overduePenalties.toLocaleString()}</div>
                {/* <p className="text-xs text-muted-foreground">+2 since last hour</p> */}
            </CardContent>
            </Card>
        </div>
        {/* Add more dashboard components here, e.g., charts, recent activity */}
         <div className="mt-8">
            <h3 className="text-xl font-semibold mb-4">More Sections (Coming Soon)</h3>
            <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>Recent Book Additions</li>
                <li>Loan Activity Chart</li>
                <li>System Logs Overview</li>
            </ul>
        </div>
    </div>
    // </AdminLayout>
  );
}
