'use server'; // Server component for initial load

import { query } from '@/lib/db';
import type { WishlistItem, Book } from '@/types'; // Import types
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Star, Trash2, Library, CalendarDays } from "lucide-react";
import { format } from 'date-fns';
import RemoveFromWishlistButton from './RemoveFromWishlistButton'; // Client component
import Link from 'next/link'; // For linking to book details/search

// --- Server Action to Fetch User's Wishlist ---
// Join with Books table to get title and availability
async function getUserWishlist(userId: number): Promise<(WishlistItem & { BookTitle?: string; AvailableCopies?: number; Genre?: string; YearOfPublication?: number })[]> {
  // IMPORTANT: Replace with actual userId
   if (isNaN(userId) || userId <= 0) return [];

  const sql = `
    SELECT
      w.WishlistItemID, w.UserID, w.BookID, w.AddedDate,
      b.Title as BookTitle, b.AvailableCopies, b.Genre, b.YearOfPublication
    FROM Wishlist w
    JOIN Books b ON w.BookID = b.BookID
    WHERE w.UserID = ?
    ORDER BY w.AddedDate DESC
  `;

  try {
    const wishlistItems = await query<(WishlistItem & { BookTitle?: string; AvailableCopies?: number; Genre?: string; YearOfPublication?: number })[]>(sql, [userId]);
    return wishlistItems.map(item => ({
      ...item,
      AddedDate: new Date(item.AddedDate),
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
                <TableHead>Availability</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wishlist.length > 0 ? (
                wishlist.map((item) => (
                  <TableRow key={item.WishlistItemID}>
                    <TableCell className="font-medium">{item.BookTitle || 'Unknown Book'}</TableCell>
                    <TableCell className="hidden sm:table-cell">{item.Genre || 'N/A'}</TableCell>
                    <TableCell className="hidden md:table-cell">{format(item.AddedDate, 'PPP')}</TableCell>
                    <TableCell>
                      <Badge variant={item.AvailableCopies && item.AvailableCopies > 0 ? 'default' : 'secondary'}>
                        {item.AvailableCopies && item.AvailableCopies > 0 ? `${item.AvailableCopies} Available` : 'Unavailable'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <RemoveFromWishlistButton wishlistItemId={item.WishlistItemID} />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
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
