'use server'; // Primarily server-rendered, actions are separate

import { query } from '@/lib/db';
import type { Loan, Book } from '@/types'; // Import Loan and Book types
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BookUp, CalendarCheck2, History } from "lucide-react";
import { format, differenceInDays, isPast } from 'date-fns'; // For date formatting and comparison
import ReturnBookButton from './ReturnBookButton'; // Client component for the button

// --- Server Action to Fetch User's Loans ---
async function getUserLoans(userId: number): Promise<(Loan & { BookTitle?: string })[]> {
  // IMPORTANT: Replace with actual userId from session/auth
   if (isNaN(userId) || userId <= 0) return [];

  const sql = `
    SELECT
      l.LoanID, l.BookID, l.UserID, l.LoanDate, l.DueDate, l.ReturnDate, l.Status,
      b.Title as BookTitle
    FROM Loans l
    JOIN Books b ON l.BookID = b.BookID
    WHERE l.UserID = ?
    ORDER BY l.Status ASC, l.DueDate ASC
  `; // Order by status (borrowed first), then due date

  try {
    const loans = await query<(Loan & { BookTitle?: string })[]>(sql, [userId]);
    // Ensure dates are Date objects
    return loans.map(loan => ({
      ...loan,
      LoanDate: new Date(loan.LoanDate),
      DueDate: new Date(loan.DueDate),
      ReturnDate: loan.ReturnDate ? new Date(loan.ReturnDate) : null,
    }));
  } catch (error) {
    console.error(`Failed to fetch loans for user ${userId}:`, error);
    return [];
  }
}


// --- Main Page Component ---
export default async function UserLoansPage() {
  // Placeholder for logged-in user ID - Replace with actual auth context/session retrieval
  const loggedInUserId = 1; // << --- !!! REPLACE WITH ACTUAL USER ID !!!

   if (!loggedInUserId) {
        // Redirect or show login message if user ID isn't available
        // For simplicity, we'll proceed, but real app needs auth check
        console.error("User ID not found. Cannot display loans.");
        // return <p>Please log in to view your loans.</p>;
    }


  const loans = await getUserLoans(loggedInUserId);
  const currentLoans = loans.filter(loan => loan.Status === 'borrowed' || loan.Status === 'overdue');
  const loanHistory = loans.filter(loan => loan.Status === 'returned');

  const getStatusBadge = (loan: Loan & { BookTitle?: string }) => {
    const today = new Date();
    today.setHours(0,0,0,0); // Compare dates only

    if (loan.Status === 'returned') {
      return <Badge variant="secondary">Returned</Badge>;
    }
    if (isPast(loan.DueDate) && !loan.ReturnDate) {
         // Update status in DB if not already 'overdue' (might do this via a nightly job too)
         // For now, just display based on date comparison
         const daysOverdue = differenceInDays(today, loan.DueDate);
         return <Badge variant="destructive">Overdue ({daysOverdue} {daysOverdue === 1 ? 'day' : 'days'})</Badge>;
    }
     const daysLeft = differenceInDays(loan.DueDate, today);
     let variant: "default" | "secondary" | "destructive" | "outline" = "default";
     if (daysLeft <= 3) variant = "destructive"; // Highlight books due soon

    return <Badge variant={variant}>Due in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}</Badge>;
  };


  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold tracking-tight">My Loans</h1>

      {/* Current Loans Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
             <BookUp className="h-5 w-5 text-primary"/> Currently Borrowed
          </CardTitle>
          <CardDescription>Books you are currently borrowing. Please return them by the due date.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book Title</TableHead>
                <TableHead>Borrowed On</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentLoans.length > 0 ? (
                currentLoans.map((loan) => (
                  <TableRow key={loan.LoanID}>
                    <TableCell className="font-medium">{loan.BookTitle || 'Unknown Book'}</TableCell>
                    <TableCell>{format(loan.LoanDate, 'PPP')}</TableCell>
                    <TableCell>{format(loan.DueDate, 'PPP')}</TableCell>
                    <TableCell>{getStatusBadge(loan)}</TableCell>
                    <TableCell className="text-right">
                      {(loan.Status === 'borrowed' || loan.Status === 'overdue') && (
                        <ReturnBookButton loanId={loan.LoanID} bookId={loan.BookID} />
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    You have no books currently borrowed. <Link href="/books/search" className="text-primary hover:underline">Browse books</Link>.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Loan History Section */}
       <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
             <History className="h-5 w-5 text-primary"/> Loan History
          </CardTitle>
          <CardDescription>Books you have borrowed and returned previously.</CardDescription>
        </CardHeader>
        <CardContent>
           <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book Title</TableHead>
                <TableHead>Borrowed On</TableHead>
                <TableHead>Returned On</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loanHistory.length > 0 ? (
                loanHistory.map((loan) => (
                  <TableRow key={loan.LoanID}>
                    <TableCell className="font-medium">{loan.BookTitle || 'Unknown Book'}</TableCell>
                    <TableCell>{format(loan.LoanDate, 'PPP')}</TableCell>
                    <TableCell>{loan.ReturnDate ? format(loan.ReturnDate, 'PPP') : 'N/A'}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                    No loan history found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

    </div>
  );
}
