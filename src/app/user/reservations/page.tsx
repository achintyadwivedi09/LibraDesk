'use server'; // Server component for initial load

import { query } from '@/lib/db';
import type { Reservation } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BookmarkCheck, Clock, Ban, History } from "lucide-react"; // Added History
import { format, isValid } from 'date-fns'; // Added isValid
import CancelReservationButton from './CancelReservationButton'; // Client component
import Link from 'next/link'; // Added Link

// --- Server Action to Fetch User's Reservations ---
// Updated to match 'reservation' and 'book' schema
async function getUserReservations(userId: number): Promise<(Reservation & { BookTitle?: string })[]> {
  // IMPORTANT: Replace with actual userId
   if (isNaN(userId) || userId <= 0) return [];

  // --- Match schema: Join `reservation` and `book`, select correct columns ---
  const sql = `
    SELECT
      r.ReservationID, r.BookID, r.UserID, r.ReservationDate, r.Status,
      b.Title as BookTitle
    FROM reservation r
    JOIN book b ON r.BookID = b.BookID
    WHERE r.UserID = ?
    ORDER BY r.Status ASC, r.ReservationDate ASC
  `; // Show Pending first

  try {
    const reservations = await query<(Reservation & { BookTitle?: string })[]>(sql, [userId]);
    return reservations.map(res => ({
      ...res,
      // Ensure ReservationDate is a valid Date object
      ReservationDate: isValid(new Date(res.ReservationDate)) ? new Date(res.ReservationDate) : new Date(), // Default if invalid
    }));
  } catch (error) {
    console.error(`Failed to fetch reservations for user ${userId}:`, error);
    return [];
  }
}


// --- Main Page Component ---
export default async function UserReservationsPage() {
  // Placeholder for logged-in user ID
  const loggedInUserId = 1; // << --- !!! REPLACE WITH ACTUAL USER ID !!!

   if (!loggedInUserId) {
       console.error("User ID not found. Cannot display reservations.");
       // return <p>Please log in to view your reservations.</p>;
   }

  const reservations = await getUserReservations(loggedInUserId);

  // Separate reservations based on schema Status
  const activeReservations = reservations.filter(r => r.Status === 'Pending' || r.Status === 'Completed'); // 'Completed' means ready for pickup in this context
  // Assuming 'Completed' status implies it was fulfilled but not yet borrowed, or represents history.
  // The schema lacks a clear 'cancelled' or 'expired' status as defined previously.
  // We'll display all non-pending as 'Past' for now.
  const pastReservations = reservations.filter(r => r.Status !== 'Pending' && r.Status !== 'Completed'); // Catch any other statuses if they exist

   // Updated status badge logic based on schema
   const getStatusBadge = (status: Reservation['Status']) => {
    switch (status) {
      case 'Pending':
        return <Badge variant="default"><Clock className="h-3 w-3 mr-1 inline"/> Pending</Badge>;
      case 'Completed': // Interpreted as 'Ready for Pickup' or historical
        return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300"><BookmarkCheck className="h-3 w-3 mr-1 inline"/> Ready/Completed</Badge>;
      // Add cases for other potential statuses if they exist in the enum or data
      default:
        return <Badge variant="secondary">{status}</Badge>; // Display unknown status
    }
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold tracking-tight">My Reservations</h1>

      {/* Active/Ready Reservations Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
             <BookmarkCheck className="h-5 w-5 text-primary"/> Current Reservations
          </CardTitle>
          <CardDescription>Books you have reserved ('Pending') or that are ready/completed.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book Title</TableHead>
                <TableHead>Reserved On</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeReservations.length > 0 ? (
                activeReservations.map((res) => (
                  <TableRow key={res.ReservationID}>
                    <TableCell className="font-medium">{res.BookTitle || 'Unknown Book'}</TableCell>
                    <TableCell>{isValid(res.ReservationDate) ? format(res.ReservationDate, 'PPP') : 'Invalid Date'}</TableCell>
                    <TableCell>{getStatusBadge(res.Status)}</TableCell>
                    <TableCell className="text-right">
                      {/* Only allow cancellation for 'Pending' reservations based on schema */}
                      {res.Status === 'Pending' && (
                        <CancelReservationButton reservationId={res.ReservationID} />
                      )}
                       {/* Message for 'Completed' status */}
                      {res.Status === 'Completed' && (
                           <span className="text-sm text-green-600">Ready/Completed</span>
                           // TODO: Add "Borrow Now" button if applicable and book is available
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    You have no active book reservations. <Link href="/books/search" className="text-primary hover:underline">Find books</Link>.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

       {/* Past Reservations Section (Optional - showing non-Pending/Completed) */}
       {pastReservations.length > 0 && (
         <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                 <History className="h-5 w-5 text-muted-foreground"/> Past Reservations
              </CardTitle>
              <CardDescription>Reservations with other statuses.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Book Title</TableHead>
                    <TableHead>Reserved On</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                    {pastReservations.map((res) => (
                      <TableRow key={res.ReservationID}>
                        <TableCell className="font-medium">{res.BookTitle || 'Unknown Book'}</TableCell>
                        <TableCell>{isValid(res.ReservationDate) ? format(res.ReservationDate, 'PPP') : 'Invalid Date'}</TableCell>
                        <TableCell>{getStatusBadge(res.Status)}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </CardContent>
         </Card>
       )}
    </div>
  );
}
