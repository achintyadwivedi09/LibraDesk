'use server'; // Server component for initial load

import { query } from '@/lib/db';
import type { Book } from '@/types';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Library, Star, Bookmark, CalendarDays, Info } from "lucide-react";
import Link from 'next/link'; // Keep Link for potential details page
import { revalidatePath } from 'next/cache'; // For revalidating paths

// --- Updated getBooks function to match 'book' schema ---
async function getBooks(searchTerm?: string): Promise<Book[]> {
  // --- Match schema: Use `book` table and columns ---
  let sql = `
    SELECT
      b.BookID, b.Title, b.Genre, b.ISBN, b.YearOfPublication,
      b.TotalCopies, b.BranchID, b.AuthorID, b.CategoryID
      -- , a.Name as AuthorName -- Join Author table if needed
    FROM book b
    -- LEFT JOIN author a ON b.AuthorID = a.AuthorID
  `;
  const params: (string | number)[] = [];

  if (searchTerm) {
    // Search by Title, Genre, ISBN (Author search needs join)
    sql += ` WHERE b.Title LIKE ? OR b.Genre LIKE ? OR b.ISBN LIKE ?`;
    params.push(`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`);
    // If joining Author: params.push(`%${searchTerm}%`);
  }

  sql += ` ORDER BY b.Title ASC`;

  try {
    // The result type needs to align with the SELECT statement.
    // AvailableCopies needs to be handled separately.
    const booksData = await query<(Omit<Book, 'AvailableCopies' | 'CreatedAt' | 'UpdatedAt'>)[]>(sql, params);

    // For each book, calculate or fetch AvailableCopies separately if needed for display.
    // This is a simplified approach; a real app might calculate this differently.
    const booksWithAvailability = await Promise.all(booksData.map(async (bookData) => {
        // Example: Calculate available = TotalCopies - current loans
        const currentLoans = await query<{ count: number }[]>('SELECT COUNT(*) as count FROM loan WHERE BookID = ? AND ReturnDate IS NULL', [bookData.BookID]);
        const availableCopies = bookData.TotalCopies - (currentLoans[0]?.count ?? 0);
        return {
            ...bookData,
            AvailableCopies: availableCopies >= 0 ? availableCopies : 0, // Ensure non-negative
            // Add dummy dates if the type strictly requires them, otherwise omit
            // CreatedAt: new Date(),
            // UpdatedAt: new Date(),
        };
    }));

    return booksWithAvailability;

  } catch (error) {
    console.error("Failed to fetch books for search:", error);
    return [];
  }
}

// --- Placeholder Actions (Updated for Schema) ---

async function borrowBookAction(bookId: string, userId: number): Promise<{ success: boolean; message: string }> {
    'use server';
    console.log(`User ${userId} attempting to borrow book ${bookId}`);

    // --- Start Transaction (Conceptual) ---
    try {
        // 1. Check Book Total Copies and Current Loans to determine availability
        const bookInfo = await query<{ TotalCopies: number }[]>('SELECT TotalCopies FROM book WHERE BookID = ?', [bookId]);
        if (bookInfo.length === 0) {
            return { success: false, message: "Book not found." };
        }
        const totalCopies = bookInfo[0].TotalCopies;

        const currentLoans = await query<{ count: number }[]>('SELECT COUNT(*) as count FROM loan WHERE BookID = ? AND ReturnDate IS NULL FOR UPDATE', [bookId]); // Lock for update
        const borrowedCount = currentLoans[0]?.count ?? 0;

        if (borrowedCount >= totalCopies) {
            return { success: false, message: "Book is currently unavailable." };
        }

        // 2. TODO: Check user's loan eligibility (max loans, overdue books, etc.) - IMPLEMENT THIS

        // 3. Insert loan record
        // --- Match schema: Use `loan` table, `IssueDate`, `DueDate` ---
        const issueDate = new Date();
        const dueDate = new Date();
        dueDate.setDate(issueDate.getDate() + 14); // Example: 14-day loan period

        // Format dates for MySQL DATE type (YYYY-MM-DD)
        const issueDateStr = issueDate.toISOString().split('T')[0];
        const dueDateStr = dueDate.toISOString().split('T')[0];

        await query('INSERT INTO loan (BookID, UserID, IssueDate, DueDate) VALUES (?, ?, ?, ?)',
            [bookId, userId, issueDateStr, dueDateStr]);

        // 4. Revalidate paths
        revalidatePath('/books/search'); // Revalidate to show updated availability
        revalidatePath('/user/loans'); // Revalidate user's loan page

        // --- Commit Transaction (Conceptual) ---
        return { success: true, message: "Book borrowed successfully!" };

    } catch (error) {
        // --- Rollback Transaction (Conceptual) ---
        console.error("Error borrowing book:", error);
        return { success: false, message: "Failed to borrow book due to a database error." };
    }
}


async function reserveBookAction(bookId: string, userId: number): Promise<{ success: boolean; message: string }> {
    'use server';
    console.log(`User ${userId} attempting to reserve book ${bookId}`);

    try {
        // 1. Check if book is *actually* unavailable
        const bookInfo = await query<{ TotalCopies: number }[]>('SELECT TotalCopies FROM book WHERE BookID = ?', [bookId]);
        if (bookInfo.length === 0) return { success: false, message: "Book not found." };
        const totalCopies = bookInfo[0].TotalCopies;
        const currentLoans = await query<{ count: number }[]>('SELECT COUNT(*) as count FROM loan WHERE BookID = ? AND ReturnDate IS NULL', [bookId]);
        const borrowedCount = currentLoans[0]?.count ?? 0;

        if (borrowedCount < totalCopies) {
            return { success: false, message: "This book is currently available to borrow directly." };
        }

        // 2. Check if user already has an active reservation for this book
        // --- Match schema: Use `reservation` table, Status 'Pending' ---
        const existingReservation = await query<{ ReservationID: number }[]>('SELECT ReservationID FROM reservation WHERE BookID = ? AND UserID = ? AND Status = ?', [bookId, userId, 'Pending']);
        if (existingReservation.length > 0) {
            return { success: false, message: "You already have an active reservation for this book." };
        }

        // 3. Add reservation record
        // --- Match schema: Use `reservation` table, `ReservationDate`, `Status` 'Pending' ---
        const reservationDate = new Date().toISOString().split('T')[0]; // Format as YYYY-MM-DD
        await query('INSERT INTO reservation (BookID, UserID, ReservationDate, Status) VALUES (?, ?, ?, ?)', [bookId, userId, reservationDate, 'Pending']);

        // 4. Revalidate paths
        revalidatePath('/user/reservations');

        return { success: true, message: "Book reserved successfully! You'll be notified when it's available." };
    } catch (error) {
        console.error("Error reserving book:", error);
        return { success: false, message: "Failed to reserve book due to a database error." };
    }
}


async function addToWishlistAction(bookId: string, userId: number): Promise<{ success: boolean; message: string }> {
    'use server';
    console.log(`User ${userId} attempting to add book ${bookId} to wishlist`);
    try {
        // 1. Check if already in wishlist
        // --- Match schema: Use `wishlist` table ---
        const existingItem = await query<{ WishlistID: number }[]>('SELECT WishlistID FROM wishlist WHERE BookID = ? AND UserID = ?', [bookId, userId]);
        if (existingItem.length > 0) {
            return { success: false, message: "This book is already in your wishlist." };
        }

        // 2. Add to Wishlist table
        // --- Match schema: Use `wishlist`, `AddedDate` ---
        const addedDate = new Date().toISOString().split('T')[0]; // Format as YYYY-MM-DD
        await query('INSERT INTO wishlist (BookID, UserID, AddedDate) VALUES (?, ?, ?)', [bookId, userId, addedDate]);

        // 3. Revalidate path
        revalidatePath('/user/wishlist');

        return { success: true, message: "Book added to your wishlist!" };
     } catch (error) {
         console.error("Error adding to wishlist:", error);
         return { success: false, message: "Failed to add book to wishlist due to a database error." };
     }
}

// --- Client Component Wrapper for Interactivity ---
function BookCardActions({ book, userId }: { book: Book; userId: number }) {
    'use client'; // Make this part client-side

    const [isBorrowing, setIsBorrowing] = useState(false);
    const [isReserving, setIsReserving] = useState(false);
    const [isWishlisting, setIsWishlisting] = useState(false);
    const { toast } = useToast(); // Assuming useToast is available
    const router = useRouter(); // Use router for refresh

    const handleBorrow = async () => {
        setIsBorrowing(true);
        const result = await borrowBookAction(book.BookID, userId);
        toast({ title: result.success ? "Success" : "Error", description: result.message, variant: result.success ? "default" : "destructive" });
        setIsBorrowing(false);
        if (result.success) router.refresh(); // Refresh page on success
    };

    const handleReserve = async () => {
        setIsReserving(true);
        const result = await reserveBookAction(book.BookID, userId);
        toast({ title: result.success ? "Success" : "Error", description: result.message, variant: result.success ? "default" : "destructive" });
        setIsReserving(false);
         if (result.success) router.refresh(); // Refresh page on success
    };

     const handleWishlist = async () => {
        setIsWishlisting(true);
        const result = await addToWishlistAction(book.BookID, userId);
        toast({ title: result.success ? "Success" : "Error", description: result.message, variant: result.success ? "default" : "destructive" });
        setIsWishlisting(false);
        // No immediate refresh needed unless showing wishlist status on card
    };

    // Determine availability based on the calculated AvailableCopies prop
    const isAvailable = book.AvailableCopies > 0;

    return (
        <div className="flex gap-2 mt-4">
            {isAvailable ? (
                <Button size="sm" onClick={handleBorrow} disabled={isBorrowing}>
                    {isBorrowing ? "Borrowing..." : "Borrow"}
                </Button>
            ) : (
                 <Button size="sm" variant="secondary" onClick={handleReserve} disabled={isReserving || book.TotalCopies <= 0}> {/* Disable reserve if total copies is 0 */}
                    {isReserving ? "Reserving..." : "Reserve"}
                 </Button>
            )}
             <Button size="sm" variant="outline" onClick={handleWishlist} disabled={isWishlisting}>
                <Star className="h-4 w-4 mr-1" /> {isWishlisting ? "Adding..." : "Wishlist"}
             </Button>
            {/* Placeholder for future "Details" button
            <Link href={`/books/${book.BookID}`}>
                <Button size="sm" variant="ghost"><Info className="h-4 w-4 mr-1" /> Details</Button>
            </Link> */}
        </div>
    );
}


// --- Main Page Component ---

export default async function BookSearchPage({
    searchParams,
}: {
    searchParams?: { query?: string };
}) {
  const searchTerm = searchParams?.query || '';
  const books = await getBooks(searchTerm);

  // Placeholder for logged-in user ID - Replace with actual auth context/session retrieval
  const loggedInUserId = 1; // << --- !!! REPLACE WITH ACTUAL USER ID !!!

  // Simplified loading state check
  const isLoading = false; // In a full client-side fetch, this would be state managed

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Search Books</h1>
        <form action="/books/search" method="GET" className="flex items-center gap-2 w-full md:w-auto">
          <Input
            type="search"
            name="query"
            placeholder="Search by title, genre, ISBN..." // Removed author for now
            defaultValue={searchTerm}
            className="flex-grow md:w-80"
            aria-label="Search books"
          />
          <Button type="submit" size="icon" variant="default">
            <Search className="h-4 w-4" />
            <span className="sr-only">Search</span>
          </Button>
        </form>
      </div>

      {/* Results Grid */}
      {isLoading && books.length === 0 && !searchTerm && (
         <div className="text-center text-muted-foreground py-8">Loading books...</div>
      )}
       {!isLoading && books.length === 0 && searchTerm && (
          <div className="text-center text-muted-foreground py-8">
            No books found matching "{searchTerm}". Try a different search term.
          </div>
       )}
       {!isLoading && books.length === 0 && !searchTerm && (
          <div className="text-center text-muted-foreground py-8">
            No books found in the library yet.
          </div>
       )}

       {books.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {books.map((book) => (
            <Card key={book.BookID} className="flex flex-col overflow-hidden shadow-md hover:shadow-lg transition-shadow duration-200">
                <CardHeader className="pb-2">
                <CardTitle className="text-lg leading-tight">{book.Title}</CardTitle>
                {/* Optional: Author Name if available and joined */}
                {/* <CardDescription>{book.AuthorName || 'Unknown Author'}</CardDescription> */}
                </CardHeader>
                <CardContent className="flex-grow space-y-2 text-sm">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Library className="h-4 w-4"/>
                        <span>{book.Genre || 'Uncategorized'}</span>
                    </div>
                    {book.YearOfPublication && (
                         <div className="flex items-center gap-1.5 text-muted-foreground">
                            <CalendarDays className="h-4 w-4"/>
                            <span>Published: {book.YearOfPublication}</span>
                        </div>
                    )}
                     {book.ISBN && (
                         <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Info className="h-4 w-4"/>
                            <span>ISBN: {book.ISBN}</span>
                        </div>
                    )}
                     {/* Display calculated availability */}
                     <Badge variant={book.AvailableCopies > 0 ? 'default' : 'secondary'} className="mt-2">
                         {book.AvailableCopies > 0 ? `${book.AvailableCopies} Available` : 'Unavailable'} / {book.TotalCopies} Total
                     </Badge>
                </CardContent>
                 <CardFooter>
                     {/* Pass book data and user ID to the client component */}
                     <BookCardActions book={book} userId={loggedInUserId} />
                 </CardFooter>
            </Card>
            ))}
        </div>
       )}

      {/* Add Pagination if needed */}
    </div>
  );
}

// Need to import useState, useToast, useRouter for the Client Component part
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
