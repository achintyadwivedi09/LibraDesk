'use server'; // Primarily server-rendered, actions are separate

import { query } from '@/lib/db';
import type { Loan, Book } from '@/types'; // Import Loan and Book types
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BookUp, CalendarCheck2, History } from "lucide-react";
import { format, differenceInDays, isPast, isValid } from 'date-fns'; // Added isValid
import ReturnBookButton from './ReturnBookButton'; // Client component for the button
import Link from 'next/link'; // Added Link


// --- Server Action to Fetch User's Loans ---
// Updated to match 'loan' and 'book' schema
async function getUserLoans(userId: number): Promise<(Loan & { BookTitle?: string })[]> {
  // IMPORTANT: Replace with actual userId from session/auth
   if (isNaN(userId) || userId <= 0) return [];

  // --- Match schema: Join `loan` and `book`, select correct columns ---
  const sql = `
    SELECT
      l.LoanID, l.BookID, l.UserID, l.IssueDate, l.DueDate, l.ReturnDate, l.FineAmount,
      b.Title as BookTitle
    FROM loan l
    JOIN book b ON l.BookID = b.BookID
    WHERE l.UserID = ?
    ORDER BY l.ReturnDate ASC, l.DueDate ASC
  `; // Order by returned status (nulls first), then due date

  try {
    const loans = await query<(Loan & { BookTitle?: string })[]>(sql, [userId]);
    // Ensure dates are Date objects and are valid
    return loans.map(loan => ({
      ...loan,
      IssueDate: isValid(new Date(loan.IssueDate)) ? new Date(loan.IssueDate) : new Date(), // Default to now if invalid
      DueDate: isValid(new Date(loan.DueDate)) ? new Date(loan.DueDate) : new Date(), // Default to now if invalid
      ReturnDate: loan.ReturnDate && isValid(new Date(loan.ReturnDate)) ? new Date(loan.ReturnDate) : null,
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
        console.error("User ID not found. Cannot display loans.");
        // return <p>Please log in to view your loans.</p>;
    }


  const loans = await getUserLoans(loggedInUserId);

  // Separate loans based on ReturnDate
  const currentLoans = loans.filter(loan => !loan.ReturnDate);
  const loanHistory = loans.filter(loan => loan.ReturnDate);

  // Function to determine status badge based on dates
  const getStatusBadge = (loan: Loan & { BookTitle?: string }) => {
    const today = new Date();
    today.setHours(0,0,0,0); // Compare dates only

    if (loan.ReturnDate) { // If returned
        return <Badge variant="secondary">Returned {format(loan.ReturnDate, 'PP')}</Badge>;
    }

    // If not returned, check if overdue
    if (isPast(loan.DueDate)) {
         const daysOverdue = differenceInDays(today, loan.DueDate);
         return <Badge variant="destructive">Overdue ({daysOverdue} {daysOverdue === 1 ? 'day' : 'days'})</Badge>;
    }

    // If not returned and not overdue, show days left
     const daysLeft = differenceInDays(loan.DueDate, today);
     let variant: "default" | "secondary" | "destructive" | "outline" = "default";
     if (daysLeft <= 3 && daysLeft >= 0) variant = "destructive"; // Highlight books due soon (use destructive for warning)
     else if (daysLeft < 0) variant = "destructive"; // Should be caught by isPast, but safety check
     else variant = "outline"; // Use outline for books not due soon


     if (daysLeft >= 0) {
         return <Badge variant={variant}>Due in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}</Badge>;
     } else {
         // This case ideally shouldn't be reached due to the isPast check above
         return <Badge variant="destructive">Overdue</Badge>;
     }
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
                <TableHead>Borrowed On</TableHead> {/* Changed from Issued On */}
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
                    {/* Use IssueDate from schema */}
                    <TableCell>{isValid(loan.IssueDate) ? format(loan.IssueDate, 'PPP') : 'Invalid Date'}</TableCell>
                    <TableCell>{isValid(loan.DueDate) ? format(loan.DueDate, 'PPP') : 'Invalid Date'}</TableCell>
                    <TableCell>{getStatusBadge(loan)}</TableCell>
                    <TableCell className="text-right">
                       {/* Show return button only if not returned */}
                      {!loan.ReturnDate && (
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
                <TableHead>Borrowed On</TableHead> {/* Changed from Issued On */}
                <TableHead>Returned On</TableHead>
                <TableHead>Fine Paid</TableHead> {/* Added Fine Amount */}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loanHistory.length > 0 ? (
                loanHistory.map((loan) => (
                  <TableRow key={loan.LoanID}>
                    <TableCell className="font-medium">{loan.BookTitle || 'Unknown Book'}</TableCell>
                    <TableCell>{isValid(loan.IssueDate) ? format(loan.IssueDate, 'PPP') : 'Invalid Date'}</TableCell>
                    {/* Display ReturnDate if valid */}
                    <TableCell>{loan.ReturnDate && isValid(loan.ReturnDate) ? format(loan.ReturnDate, 'PPP') : 'N/A'}</TableCell>
                    {/* Display FineAmount */}
                    <TableCell>{loan.FineAmount !== null && loan.FineAmount !== undefined ? `$${loan.FineAmount.toFixed(2)}` : 'N/A'}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8"> {/* Updated colspan */}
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
