'use server'; // Server component for initial load

import { query } from '@/lib/db';
import type { Reservation } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BookmarkCheck, Clock, Ban } from "lucide-react";
import { format } from 'date-fns';
import CancelReservationButton from './CancelReservationButton'; // Client component

// --- Server Action to Fetch User's Reservations ---
async function getUserReservations(userId: number): Promise<(Reservation & { BookTitle?: string })[]> {
  // IMPORTANT: Replace with actual userId
   if (isNaN(userId) || userId <= 0) return [];

  const sql = `
    SELECT
      r.ReservationID, r.BookID, r.UserID, r.ReservationDate, r.Status,
      b.Title as BookTitle
    FROM Reservations r
    JOIN Books b ON r.BookID = b.BookID
    WHERE r.UserID = ?
    ORDER BY r.Status ASC, r.ReservationDate ASC
  `; // Show active first

  try {
    const reservations = await query<(Reservation & { BookTitle?: string })[]>(sql, [userId]);
    return reservations.map(res => ({
      ...res,
      ReservationDate: new Date(res.ReservationDate),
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
  const activeReservations = reservations.filter(r => r.Status === 'active' || r.Status === 'fulfilled'); // Include 'fulfilled' (ready for pickup)
  const pastReservations = reservations.filter(r => r.Status === 'cancelled'); // Could add 'expired' if implemented

   const getStatusBadge = (status: Reservation['Status']) => {
    switch (status) {
      case 'active':
        return <Badge variant="default"><Clock className="h-3 w-3 mr-1 inline"/> Active</Badge>;
      case 'fulfilled': // Book is ready for pickup
        return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300"><BookmarkCheck className="h-3 w-3 mr-1 inline"/> Ready for Pickup</Badge>;
      case 'cancelled':
        return <Badge variant="secondary"><Ban className="h-3 w-3 mr-1 inline"/> Cancelled</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold tracking-tight">My Reservations</h1>

      {/* Active/Ready Reservations Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
             <BookmarkCheck className="h-5 w-5 text-primary"/> Active Reservations
          </CardTitle>
          <CardDescription>Books you have reserved. You'll be notified when a book marked 'Ready for Pickup' becomes available.</CardDescription>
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
                    <TableCell>{format(res.ReservationDate, 'PPP')}</TableCell>
                    <TableCell>{getStatusBadge(res.Status)}</TableCell>
                    <TableCell className="text-right">
                      {/* Only allow cancellation for 'active' reservations */}
                      {res.Status === 'active' && (
                        <CancelReservationButton reservationId={res.ReservationID} />
                      )}
                       {/* Optionally show a message or different button for 'fulfilled' */}
                      {res.Status === 'fulfilled' && (
                           <span className="text-sm text-green-600">Ready to borrow!</span>
                           // Or maybe a link to borrow page?
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    You have no active book reservations.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

       {/* Past Reservations Section (Optional) */}
       {pastReservations.length > 0 && (
         <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                 <History className="h-5 w-5 text-muted-foreground"/> Past Reservations
              </CardTitle>
              <CardDescription>Reservations that have been cancelled.</CardDescription>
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
                        <TableCell>{format(res.ReservationDate, 'PPP')}</TableCell>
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

// Import History icon if used
import { History } from 'lucide-react';
