'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { query } from '@/lib/db'; // Import query function
import { Loader2, Undo2 } from 'lucide-react';
// Assuming revalidatePath is needed if not using router.refresh()
// import { revalidatePath } from 'next/cache'; // Import revalidatePath

// --- Server Action to Return a Book ---
async function returnBookAction(loanId: number, bookId: number): Promise<{ success: boolean; message: string }> {
  'use server';

  if (isNaN(loanId) || loanId <= 0 || isNaN(bookId) || bookId <= 0) {
    return { success: false, message: "Invalid loan or book ID." };
  }

  console.log(`Attempting to return book for Loan ID: ${loanId}, Book ID: ${bookId}`);

  // --- Start Transaction ---
  // const connection = await pool.getConnection(); // Get connection from pool if using transactions directly
  // await connection.beginTransaction();

  try {
    // 1. Check if the loan exists and is 'borrowed' or 'overdue'
    const loanCheck = await query<{ Status: 'borrowed' | 'returned' | 'overdue' }[]>(
        'SELECT Status FROM Loans WHERE LoanID = ? FOR UPDATE', // Lock row during transaction
        [loanId]
    );

    if (loanCheck.length === 0 || loanCheck[0].Status === 'returned') {
    //   await connection.rollback();
      return { success: false, message: "Loan not found or already returned." };
    }

    // 2. Update the loan status and return date
    const returnDate = new Date();
    const updateLoanResult = await query<{ affectedRows: number }>(
      'UPDATE Loans SET Status = ?, ReturnDate = ? WHERE LoanID = ?',
      ['returned', returnDate, loanId]
    );

    if (updateLoanResult.affectedRows === 0) {
        // This shouldn't happen if the SELECT FOR UPDATE worked, but check anyway
        // await connection.rollback();
        return { success: false, message: "Failed to update loan status." };
    }

    // 3. Increment the available copies count for the book
    const updateBookResult = await query<{ affectedRows: number }>(
      'UPDATE Books SET AvailableCopies = AvailableCopies + 1 WHERE BookID = ?',
      [bookId]
    );

     if (updateBookResult.affectedRows === 0) {
         // Log this error, might indicate data inconsistency
         console.error(`Failed to increment AvailableCopies for BookID ${bookId} during return of LoanID ${loanId}. Book might not exist.`);
         // Decide whether to rollback or proceed with a warning
         // For now, let's treat it as potentially okay if the loan is marked returned, but log it.
         // await connection.rollback();
         // return { success: false, message: "Failed to update book availability count." };
     }

     // 4. TODO: Check Reservations - If there are active reservations for this book, notify the next user.
     const reservations = await query<{ ReservationID: number, UserID: number }[]>(
         "SELECT ReservationID, UserID FROM Reservations WHERE BookID = ? AND Status = 'active' ORDER BY ReservationDate ASC LIMIT 1",
         [bookId]
     );
     if (reservations.length > 0) {
         const nextReservation = reservations[0];
         // Update reservation status (e.g., 'fulfilled' or 'ready_for_pickup')
         await query("UPDATE Reservations SET Status = 'fulfilled' WHERE ReservationID = ?", [nextReservation.ReservationID]);
         // Send notification to UserID: nextReservation.UserID
         console.log(`Notification: Book ${bookId} is now available for user ${nextReservation.UserID} (Reservation ${nextReservation.ReservationID})`);
         // Implement actual notification system (email, in-app message, etc.)
     }


    // await connection.commit();
    console.log(`Loan ${loanId} returned successfully.`);

    // Revalidate paths to update UI across the app
    // revalidatePath('/user/loans');
    // revalidatePath('/books/search'); // Update availability count on search page
    // revalidatePath(`/admin/books`); // Update count in admin view too
    // Consider revalidating user notifications if implemented

    return { success: true, message: "Book returned successfully!" };

  } catch (error) {
    // await connection.rollback();
    console.error(`Error returning book for Loan ID ${loanId}:`, error);
    return { success: false, message: "Database error occurred while returning the book." };
  } finally {
    // if (connection) connection.release();
    // --- End Transaction ---
  }
}


// --- Client Component ---
interface ReturnBookButtonProps {
  loanId: number;
  bookId: number;
}

export default function ReturnBookButton({ loanId, bookId }: ReturnBookButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter(); // If using app router refresh

  const handleReturn = async () => {
    setIsLoading(true);
    const result = await returnBookAction(loanId, bookId);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Success",
        description: result.message,
      });
      // Refresh the current page to show updated loan status
       window.location.reload(); // Simple refresh for MVP
      // Or use App Router's refresh:
      // router.refresh();
    } else {
      toast({
        title: "Return Failed",
        description: result.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleReturn}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Undo2 className="mr-2 h-4 w-4" />
      )}
      Return Book
    </Button>
  );
}

// Need useRouter if using App Router refresh
import { useRouter } from 'next/navigation';
