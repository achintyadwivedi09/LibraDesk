'use server'; // Server component for initial load

import { query } from '@/lib/db';
import type { Book } from '@/types';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Library, Star, Bookmark, CalendarDays, Info } from "lucide-react";
import Link from 'next/link'; // Keep Link for potential details page

// Assume getBooks function exists similar to admin/books/page.tsx
async function getBooks(searchTerm?: string): Promise<Book[]> {
  let sql = `
    SELECT
      b.BookID, b.Title, b.Genre, b.ISBN, b.YearOfPublication,
      b.TotalCopies, b.AvailableCopies, b.BranchID, b.AuthorID, b.CategoryID,
      b.CreatedAt, b.UpdatedAt
      -- , a.Name as AuthorName -- Join Author table if needed
    FROM Books b
    -- LEFT JOIN Authors a ON b.AuthorID = a.AuthorID
  `;
  const params: (string | number)[] = [];

  if (searchTerm) {
    // Search by Title, Author Name (if joined), Genre, ISBN
    sql += ` WHERE b.Title LIKE ? OR b.Genre LIKE ? OR b.ISBN LIKE ?`;
    // If joining Author: OR a.Name LIKE ?
    params.push(`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`);
    // If joining Author: params.push(`%${searchTerm}%`);
  }

  sql += ` ORDER BY b.Title ASC`;

  try {
    const books = await query<Book[]>(sql, params);
    return books.map(book => ({
        ...book,
        CreatedAt: new Date(book.CreatedAt),
        UpdatedAt: new Date(book.UpdatedAt),
    }));
  } catch (error) {
    console.error("Failed to fetch books for search:", error);
    return [];
  }
}

// --- Placeholder Actions (Need Client Components + Server Actions) ---

async function borrowBookAction(bookId: number, userId: number): Promise<{ success: boolean; message: string }> {
    'use server';
    console.log(`User ${userId} attempting to borrow book ${bookId}`);
    // 1. Check if book is available
    // 2. Check user loan limits/status
    // 3. Create Loan record
    // 4. Decrement AvailableCopies
    // 5. Add notification (optional)
    // NOTE: This requires knowing the logged-in user's ID.
    // For MVP, we might need to pass it or retrieve it from session/auth context.
    // Let's simulate success/failure for now.
    // Replace with actual DB logic using query()
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate DB call
    const isAvailable = true; // Replace with actual check: SELECT AvailableCopies FROM Books WHERE BookID = ?
    if (isAvailable) {
         // --- Start Transaction ---
         // const connection = await pool.getConnection(); // Assuming pool exists
         // await connection.beginTransaction();
         try {
             // Check availability again inside transaction
             const bookCheck = await query<{ AvailableCopies: number }[]>('SELECT AvailableCopies FROM Books WHERE BookID = ? FOR UPDATE', [bookId]);
             if (bookCheck.length === 0 || bookCheck[0].AvailableCopies <= 0) {
                 // await connection.rollback();
                 return { success: false, message: "Book is no longer available." };
             }

             // TODO: Check user's loan eligibility (e.g., max loans, overdue books)

             // Decrement available copies
             await query('UPDATE Books SET AvailableCopies = AvailableCopies - 1 WHERE BookID = ?', [bookId]);

             // Insert loan record
             const loanDate = new Date();
             const dueDate = new Date();
             dueDate.setDate(loanDate.getDate() + 14); // Example: 14-day loan period
             await query('INSERT INTO Loans (BookID, UserID, LoanDate, DueDate, Status) VALUES (?, ?, ?, ?, ?)',
                 [bookId, userId, loanDate, dueDate, 'borrowed']);

             // await connection.commit();
             // revalidatePath('/books/search'); // Revalidate to show updated availability
             // revalidatePath('/user/loans'); // Revalidate user's loan page
             return { success: true, message: "Book borrowed successfully!" };
         } catch (error) {
             // await connection.rollback();
             console.error("Error borrowing book:", error);
             return { success: false, message: "Failed to borrow book due to a database error." };
         } finally {
             // if (connection) connection.release();
             // --- End Transaction ---
         }
    } else {
        return { success: false, message: "Book is currently unavailable." };
    }
}

async function reserveBookAction(bookId: number, userId: number): Promise<{ success: boolean; message: string }> {
    'use server';
    console.log(`User ${userId} attempting to reserve book ${bookId}`);
     // 1. Check if book is *actually* unavailable (AvailableCopies <= 0)
     // 2. Check if user already has an active reservation for this book
     // 3. Add reservation record
     // 4. Add notification (optional)
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate DB call
    const isUnavailable = true; // Replace with actual check
     if (isUnavailable) {
         try {
             // Check if already reserved by this user
             const existingReservation = await query<{ ReservationID: number }[]>('SELECT ReservationID FROM Reservations WHERE BookID = ? AND UserID = ? AND Status = ?', [bookId, userId, 'active']);
             if (existingReservation.length > 0) {
                 return { success: false, message: "You already have an active reservation for this book." };
             }

             // Add reservation
             await query('INSERT INTO Reservations (BookID, UserID, ReservationDate, Status) VALUES (?, ?, NOW(), ?)', [bookId, userId, 'active']);
             // revalidatePath('/books/search');
             // revalidatePath('/user/reservations');
             return { success: true, message: "Book reserved successfully! You'll be notified when it's available." };
         } catch (error) {
             console.error("Error reserving book:", error);
             return { success: false, message: "Failed to reserve book due to a database error." };
         }
     } else {
         return { success: false, message: "This book is currently available to borrow directly." };
     }
}

async function addToWishlistAction(bookId: number, userId: number): Promise<{ success: boolean; message: string }> {
    'use server';
    console.log(`User ${userId} attempting to add book ${bookId} to wishlist`);
    // 1. Check if already in wishlist
    // 2. Add to Wishlist table
    await new Promise(resolve => setTimeout(resolve, 500)); // Simulate DB call
     try {
         const existingItem = await query<{ WishlistItemID: number }[]>('SELECT WishlistItemID FROM Wishlist WHERE BookID = ? AND UserID = ?', [bookId, userId]);
         if (existingItem.length > 0) {
             return { success: false, message: "This book is already in your wishlist." };
         }

         await query('INSERT INTO Wishlist (BookID, UserID, AddedDate) VALUES (?, ?, NOW())', [bookId, userId]);
         // revalidatePath('/user/wishlist');
         return { success: true, message: "Book added to your wishlist!" };
     } catch (error) {
         console.error("Error adding to wishlist:", error);
         return { success: false, message: "Failed to add book to wishlist due to a database error." };
     }
}

// --- Client Component Wrapper for Interactivity ---
// We need a client component to handle the form submission and state for feedback/actions
// Let's create a simple placeholder structure for now. Full implementation
// would involve useFormState, useToast etc.

function BookCardActions({ book, userId }: { book: Book; userId: number }) {
    'use client'; // Make this part client-side

    const [isBorrowing, setIsBorrowing] = useState(false);
    const [isReserving, setIsReserving] = useState(false);
    const [isWishlisting, setIsWishlisting] = useState(false);
    const { toast } = useToast(); // Assuming useToast is available

    const handleBorrow = async () => {
        setIsBorrowing(true);
        const result = await borrowBookAction(book.BookID, userId); // Pass userId
        toast({ title: result.success ? "Success" : "Error", description: result.message, variant: result.success ? "default" : "destructive" });
        setIsBorrowing(false);
        // Trigger re-fetch/revalidation if needed (e.g., using router.refresh() or state management)
         window.location.reload(); // Simple refresh for MVP
    };

    const handleReserve = async () => {
        setIsReserving(true);
        const result = await reserveBookAction(book.BookID, userId); // Pass userId
        toast({ title: result.success ? "Success" : "Error", description: result.message, variant: result.success ? "default" : "destructive" });
        setIsReserving(false);
         window.location.reload(); // Simple refresh for MVP
    };

     const handleWishlist = async () => {
        setIsWishlisting(true);
        const result = await addToWishlistAction(book.BookID, userId); // Pass userId
        toast({ title: result.success ? "Success" : "Error", description: result.message, variant: result.success ? "default" : "destructive" });
        setIsWishlisting(false);
        // No immediate refresh needed unless showing wishlist status on card
    };


    return (
        <div className="flex gap-2 mt-4">
            {book.AvailableCopies > 0 ? (
                <Button size="sm" onClick={handleBorrow} disabled={isBorrowing}>
                    {isBorrowing ? "Borrowing..." : "Borrow"}
                </Button>
            ) : (
                 <Button size="sm" variant="secondary" onClick={handleReserve} disabled={isReserving}>
                    {isReserving ? "Reserving..." : "Reserve"}
                 </Button>
            )}
             <Button size="sm" variant="outline" onClick={handleWishlist} disabled={isWishlisting}>
                <Star className="h-4 w-4 mr-1" /> {isWishlisting ? "Adding..." : "Wishlist"}
             </Button>
            {/* Placeholder for future "Details" button */}
            {/* <Link href={`/books/${book.BookID}`}>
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

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Search Books</h1>
        <form action="/books/search" method="GET" className="flex items-center gap-2 w-full md:w-auto">
          <Input
            type="search"
            name="query"
            placeholder="Search by title, author, genre, ISBN..."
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
                {/* Optional Image Placeholder */}
                {/* <img src={`https://picsum.photos/seed/${book.BookID}/400/250`} alt={`Cover for ${book.Title}`} className="w-full h-40 object-cover"/> */}
                <CardHeader className="pb-2">
                <CardTitle className="text-lg leading-tight">{book.Title}</CardTitle>
                {/* Optional: Author Name if available */}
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

// Need to import useState and useToast for the Client Component part
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

// Need Loading state management for better UX
const isLoading = false; // Replace with actual loading state if implementing client-side search/filter

