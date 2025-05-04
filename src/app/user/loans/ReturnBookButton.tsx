'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { query } from '@/lib/db'; // Import query function
import { Loader2, Undo2 } from 'lucide-react';
import { useRouter } from 'next/navigation'; // Import useRouter for refresh
// Assuming revalidatePath is needed if not using router.refresh()
// import { revalidatePath } from 'next/cache'; // Import revalidatePath

// --- Server Action to Return a Book ---
// Updated to match 'loan' and 'book' schema
async function returnBookAction(loanId: number, bookId: string): Promise<{ success: boolean; message: string }> {
  'use server';

  if (isNaN(loanId) || loanId <= 0 || !bookId) {
    return { success: false, message: "Invalid loan or book ID." };
  }

  console.log(`Attempting to return book for Loan ID: ${loanId}, Book ID: ${bookId}`);

  // --- Start Transaction (Conceptual - Pool handles connections) ---
  try {
    // 1. Check if the loan exists and is not already returned
    // --- Match schema: Use `loan` table, check `ReturnDate` ---
    const loanCheck = await query<{ ReturnDate: Date | null }[]>(
        'SELECT ReturnDate FROM loan WHERE LoanID = ? FOR UPDATE', // Lock row during transaction
        [loanId]
    );

    if (loanCheck.length === 0 || loanCheck[0].ReturnDate !== null) {
      return { success: false, message: "Loan not found or already returned." };
    }

    // 2. Update the loan return date
    // --- Match schema: Update `ReturnDate` in `loan` table ---
    const returnDate = new Date();
    const updateLoanResult = await query<{ affectedRows: number }>(
      'UPDATE loan SET ReturnDate = ? WHERE LoanID = ?',
      [returnDate, loanId]
    );

    if (updateLoanResult.affectedRows === 0) {
        return { success: false, message: "Failed to update loan record." };
    }

    // 3. Increment the available copies count for the book
    // --- Match schema: Update `AvailableCopies` in `book` table ---
    // NOTE: The original `book` schema doesn't have `AvailableCopies`.
    // This logic assumes `AvailableCopies` is managed elsewhere or needs adjustment.
    // If `AvailableCopies` isn't in the DB, this part should be removed or adapted.
    // For now, assuming it *should* exist based on previous types:
    /*
    const updateBookResult = await query<{ affectedRows: number }>(
      'UPDATE book SET AvailableCopies = AvailableCopies + 1 WHERE BookID = ?',
      [bookId]
    );

     if (updateBookResult.affectedRows === 0) {
         console.error(`Failed to increment AvailableCopies for BookID ${bookId} during return of LoanID ${loanId}. Book might not exist.`);
         // Decide if this is critical or just a warning
     }
     */
     // --- If AvailableCopies is NOT in DB, remove the block above ---
     console.log(`AvailableCopies increment skipped/failed for BookID ${bookId} as it's not in the schema or update failed.`);


     // 4. TODO: Check Reservations - If there are active reservations for this book, notify the next user.
     // --- Match schema: Use `reservation` table, Status 'Pending' ---
     const reservations = await query<{ ReservationID: number, UserID: number }[]>(
         "SELECT ReservationID, UserID FROM reservation WHERE BookID = ? AND Status = 'Pending' ORDER BY ReservationDate ASC LIMIT 1",
         [bookId]
     );
     if (reservations.length > 0) {
         const nextReservation = reservations[0];
         // Update reservation status (e.g., 'Completed' or a new 'Ready' status if added)
         // Assuming 'Completed' means ready for pickup based on schema.
         // --- Match schema: Update Status to 'Completed' ---
         await query("UPDATE reservation SET Status = 'Completed' WHERE ReservationID = ?", [nextReservation.ReservationID]);
         // Send notification to UserID: nextReservation.UserID
         console.log(`Notification: Book ${bookId} is now available for user ${nextReservation.UserID} (Reservation ${nextReservation.ReservationID})`);
         // Implement actual notification system (email, in-app message, etc.)
     }


    // --- Commit Transaction (Conceptual - Handled by single queries) ---
    console.log(`Loan ${loanId} returned successfully.`);

    // Revalidate paths to update UI across the app
    // revalidatePath('/user/loans');
    // revalidatePath('/books/search'); // Update availability count on search page
    // revalidatePath(`/admin/books`); // Update count in admin view too

    return { success: true, message: "Book returned successfully!" };

  } catch (error) {
    // --- Rollback Transaction (Conceptual) ---
    console.error(`Error returning book for Loan ID ${loanId}:`, error);
    return { success: false, message: "Database error occurred while returning the book." };
  } finally {
    // --- Release Connection (Conceptual - Handled by pool) ---
  }
}


// --- Client Component ---
interface ReturnBookButtonProps {
  loanId: number;
  bookId: string; // Changed to string to match BookID type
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
       router.refresh(); // Use App Router's refresh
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
