'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { query } from '@/lib/db'; // Import query function
import { Loader2, Ban } from 'lucide-react';
import { useRouter } from 'next/navigation'; // Import useRouter for refresh

// --- Server Action to Cancel a Reservation ---
async function cancelReservationAction(reservationId: number): Promise<{ success: boolean; message: string }> {
  'use server';

  if (isNaN(reservationId) || reservationId <= 0) {
    return { success: false, message: "Invalid reservation ID." };
  }

  console.log(`Attempting to cancel reservation ID: ${reservationId}`);

  try {
    // Check if the reservation exists and is 'active' (can't cancel fulfilled/already cancelled)
    const reservationCheck = await query<{ Status: Reservation['Status'] }[]>(
      'SELECT Status FROM Reservations WHERE ReservationID = ?',
      [reservationId]
    );

    if (reservationCheck.length === 0) {
      return { success: false, message: "Reservation not found." };
    }
     if (reservationCheck[0].Status !== 'active') {
        return { success: false, message: `Cannot cancel reservation with status: ${reservationCheck[0].Status}.` };
     }

    // Update the reservation status to 'cancelled'
    const result = await query<{ affectedRows: number }>(
      'UPDATE Reservations SET Status = ? WHERE ReservationID = ? AND Status = ?',
      ['cancelled', reservationId, 'active'] // Ensure it's still active when updating
    );

    if (result.affectedRows > 0) {
      console.log(`Reservation ${reservationId} cancelled successfully.`);
      // Revalidate the path to update the UI
      // revalidatePath('/user/reservations');
      return { success: true, message: "Reservation cancelled successfully." };
    } else {
      // This might happen if the status changed between the SELECT and UPDATE (race condition)
      console.warn(`Failed to cancel reservation ${reservationId}. Status might have changed.`);
      return { success: false, message: "Failed to cancel reservation. It might have already been fulfilled or cancelled." };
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
      // Or use window.location.reload(); for a full page reload if needed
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

// Need Reservation type if using it directly in component state/props (not needed here)
// import type { Reservation } from '@/types';
