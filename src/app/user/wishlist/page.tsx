'use server'; // Server component for initial load

import { query } from '@/lib/db';
import type { WishlistItem, Book } from '@/types'; // Import types
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Star, Trash2, Library, CalendarDays } from "lucide-react";
import { format, isValid } from 'date-fns'; // Added isValid
import RemoveFromWishlistButton from './RemoveFromWishlistButton'; // Client component
import Link from 'next/link'; // For linking to book details/search

// --- Server Action to Fetch User's Wishlist ---
// Updated to match 'wishlist' and 'book' schema
async function getUserWishlist(userId: number): Promise<(WishlistItem & { BookTitle?: string; AvailableCopies?: number; Genre?: string; YearOfPublication?: number })[]> {
  // IMPORTANT: Replace with actual userId
   if (isNaN(userId) || userId <= 0) return [];

  // --- Match schema: Join `wishlist` and `book`, select correct columns ---
  // Note: 'AvailableCopies' is NOT in the provided 'book' schema.
  // We will select other available fields like Genre, YearOfPublication.
  // The 'AvailableCopies' logic in the component might need adjustment or removal.
  const sql = `
    SELECT
      w.WishlistID, w.UserID, w.BookID, w.AddedDate,
      b.Title as BookTitle, b.Genre, b.YearOfPublication -- Selecting fields from 'book' schema
      -- b.AvailableCopies -- This field is not in the 'book' schema provided
    FROM wishlist w
    JOIN book b ON w.BookID = b.BookID
    WHERE w.UserID = ?
    ORDER BY w.AddedDate DESC
  `;

  try {
    // The query result type needs to match the SELECT statement.
    const wishlistItems = await query<(Omit<WishlistItem, 'AvailableCopies'> & { BookTitle?: string; Genre?: string; YearOfPublication?: number })[]>(sql, [userId]);

    // Map results, ensuring AddedDate is valid. Add a placeholder for AvailableCopies if needed by UI.
    return wishlistItems.map(item => ({
      ...item,
      AddedDate: isValid(new Date(item.AddedDate)) ? new Date(item.AddedDate) : new Date(), // Default if invalid
      AvailableCopies: 0, // Placeholder or fetch separately if required by application logic
    }));
  } catch (error) {
    console.error(`Failed to fetch wishlist for user ${userId}:`, error);
    return [];
  }
}

// --- Main Page Component ---
export default async function UserWishlistPage() {
  // Placeholder for logged-in user ID
  const loggedInUserId = 1; // << --- !!! REPLACE WITH ACTUAL USER ID !!!

   if (!loggedInUserId) {
        console.error("User ID not found. Cannot display wishlist.");
        // return <p>Please log in to view your wishlist.</p>;
   }

  const wishlist = await getUserWishlist(loggedInUserId);

  // Function to determine availability text (based on placeholder AvailableCopies)
  const getAvailabilityText = (copies: number | undefined): string => {
      // Logic depends on how AvailableCopies is truly managed.
      // If it's always 0 because it's not in the DB, this badge is less useful.
      if (copies === undefined) return 'Unknown';
      return copies > 0 ? `${copies} Available` : 'Unavailable';
  };


  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
        <Star className="h-7 w-7 text-primary"/> My Wishlist
      </h1>

      <Card>
        <CardHeader>
          <CardTitle>Saved Books</CardTitle>
          <CardDescription>Books you're interested in borrowing.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Book Title</TableHead>
                <TableHead className="hidden sm:table-cell">Genre</TableHead>
                <TableHead className="hidden md:table-cell">Added On</TableHead>
                {/* <TableHead>Availability</TableHead> */} {/* Commented out as AvailableCopies is not reliably sourced from DB schema */}
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wishlist.length > 0 ? (
                wishlist.map((item) => (
                  <TableRow key={item.WishlistID}> {/* Use WishlistID */}
                    <TableCell className="font-medium">{item.BookTitle || 'Unknown Book'}</TableCell>
                    <TableCell className="hidden sm:table-cell">{item.Genre || 'N/A'}</TableCell>
                    <TableCell className="hidden md:table-cell">{isValid(item.AddedDate) ? format(item.AddedDate, 'PPP') : 'Invalid Date'}</TableCell>
                    {/* <TableCell>
                      <Badge variant={item.AvailableCopies && item.AvailableCopies > 0 ? 'default' : 'secondary'}>
                        {getAvailabilityText(item.AvailableCopies)}
                      </Badge>
                    </TableCell> */}
                    <TableCell className="text-right">
                      <RemoveFromWishlistButton wishlistItemId={item.WishlistID} /> {/* Use WishlistID */}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  {/* Update colspan */}
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    Your wishlist is empty. <Link href="/books/search" className="text-primary hover:underline">Add some books</Link>!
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
