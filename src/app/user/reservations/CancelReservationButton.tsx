'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { query } from '@/lib/db'; // Import query function
import { Loader2, Ban } from 'lucide-react';
import { useRouter } from 'next/navigation'; // Import useRouter for refresh
import type { Reservation } from '@/types'; // Import Reservation type

// --- Server Action to Cancel a Reservation ---
// Updated to match 'reservation' schema
async function cancelReservationAction(reservationId: number): Promise<{ success: boolean; message: string }> {
  'use server';

  if (isNaN(reservationId) || reservationId <= 0) {
    return { success: false, message: "Invalid reservation ID." };
  }

  console.log(`Attempting to cancel reservation ID: ${reservationId}`);

  try {
    // Check if the reservation exists and is 'Pending' (schema status)
    // --- Match schema: Use `reservation` table, check `Status` ---
    const reservationCheck = await query<{ Status: Reservation['Status'] }[]>(
      'SELECT Status FROM reservation WHERE ReservationID = ?',
      [reservationId]
    );

    if (reservationCheck.length === 0) {
      return { success: false, message: "Reservation not found." };
    }
    // --- Match schema: Only 'Pending' can be cancelled ---
     if (reservationCheck[0].Status !== 'Pending') {
        return { success: false, message: `Cannot cancel reservation with status: ${reservationCheck[0].Status}.` };
     }

    // Option 1: Update status to a 'Cancelled' state (if added to schema)
    /*
    const result = await query<{ affectedRows: number }>(
      'UPDATE reservation SET Status = ? WHERE ReservationID = ? AND Status = ?',
      ['Cancelled', reservationId, 'Pending'] // Assumes 'Cancelled' status exists
    );
    */

    // Option 2: Delete the reservation record if no 'Cancelled' status exists
     const result = await query<{ affectedRows: number }>(
       'DELETE FROM reservation WHERE ReservationID = ? AND Status = ?',
       [reservationId, 'Pending']
     );


    if (result.affectedRows > 0) {
      console.log(`Reservation ${reservationId} cancelled successfully.`);
      // Revalidate the path to update the UI
      // revalidatePath('/user/reservations');
      return { success: true, message: "Reservation cancelled successfully." };
    } else {
      // This might happen if the status changed between the SELECT and UPDATE/DELETE
      console.warn(`Failed to cancel reservation ${reservationId}. Status might have changed.`);
      return { success: false, message: "Failed to cancel reservation. It might have already been completed or cancelled." };
    }
  } catch (error) {
    console.error(`Error cancelling reservation ${reservationId}:`, error);
    return { success: false, message: "Database error occurred while cancelling the reservation." };
  }
}


// --- Client Component ---
interface CancelReservationButtonProps {
  reservationId: number;
}

export default function CancelReservationButton({ reservationId }: CancelReservationButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter(); // Use router for refresh

  const handleCancel = async () => {
    // Optional: Add confirmation dialog
    // const confirmCancel = confirm("Are you sure you want to cancel this reservation?");
    // if (!confirmCancel) return;

    setIsLoading(true);
    const result = await cancelReservationAction(reservationId);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Success",
        description: result.message,
      });
      // Refresh the current page to show updated reservation status
       router.refresh(); // Use Next.js App Router's refresh feature
    } else {
      toast({
        title: "Cancellation Failed",
        description: result.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleCancel}
      disabled={isLoading}
      className="text-destructive border-destructive hover:bg-destructive/10 hover:text-destructive"
    >
      {isLoading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Ban className="mr-2 h-4 w-4" />
      )}
      Cancel
    </Button>
  );
}
