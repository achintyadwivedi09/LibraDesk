'use client'; // This component uses client-side state and form handling

import { useState, useEffect, type FormEvent } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { query } from '@/lib/db'; // Import the query function
import type { Book } from '@/types'; // Import the Book type
import { Skeleton } from '@/components/ui/skeleton'; // Import Skeleton

// Server action to fetch a single book by ID
async function getBookById(bookId: number): Promise<Book | null> {
  'use server';
  if (isNaN(bookId) || bookId <= 0) return null;

  try {
    const sql = `
        SELECT BookID, Title, ISBN, Genre, YearOfPublication, TotalCopies, AvailableCopies, CreatedAt, UpdatedAt
        FROM Books
        WHERE BookID = ?
    `;
    const books = await query<Book[]>(sql, [bookId]);

    if (books.length > 0) {
         const book = books[0];
         return {
             ...book,
             CreatedAt: new Date(book.CreatedAt),
             UpdatedAt: new Date(book.UpdatedAt),
         };
    } else {
      return null;
    }
  } catch (error) {
    console.error(`Error fetching book with ID ${bookId}:`, error);
    return null;
  }
}

// Server action to update a book
async function updateBookAction(bookId: number, formData: FormData): Promise<{ success: boolean; message: string }> {
  'use server';

  if (isNaN(bookId) || bookId <= 0) {
    return { success: false, message: "Invalid Book ID." };
  }

  const title = formData.get('title') as string;
  const isbn = formData.get('isbn') as string | null;
  const genre = formData.get('genre') as string | null;
  const year = formData.get('year') as string | null;
  const totalCopies = formData.get('totalCopies') as string;
  // Important: Need current available copies to adjust correctly
  const currentAvailableCopies = parseInt(formData.get('currentAvailableCopies') as string, 10);

  // Basic Validation
  if (!title || !totalCopies) {
    return { success: false, message: "Title and Total Copies are required." };
  }

  const totalCopiesNum = parseInt(totalCopies, 10);
  if (isNaN(totalCopiesNum) || totalCopiesNum < 0) { // Allow 0 copies temporarily if needed, but usually >= 1
     return { success: false, message: "Total Copies must be a non-negative number." };
  }

  // Validate AvailableCopies based on TotalCopies change
  const currentTotalCopiesResult = await query<{ TotalCopies: number }[]>('SELECT TotalCopies FROM Books WHERE BookID = ?', [bookId]);
  if(currentTotalCopiesResult.length === 0) return { success: false, message: "Book not found for update." };
  const currentTotalCopies = currentTotalCopiesResult[0].TotalCopies;

  const diff = totalCopiesNum - currentTotalCopies; // Change in total copies
  const newAvailableCopies = currentAvailableCopies + diff;

  if (newAvailableCopies < 0) {
      return { success: false, message: `Cannot reduce Total Copies below the number of currently borrowed books (${currentTotalCopies - currentAvailableCopies}). New available count would be ${newAvailableCopies}.` };
  }


  const yearNum = year ? parseInt(year, 10) : null;
   if (year && (isNaN(yearNum) || yearNum < 1000 || yearNum > new Date().getFullYear() + 1)) {
     return { success: false, message: "Please enter a valid publication year." };
   }

  try {
     // Ensure ISBN is unique if provided and changed
    if (isbn) {
        const existingBook = await query<{ BookID: number }[]>('SELECT BookID FROM Books WHERE ISBN = ? AND BookID != ?', [isbn, bookId]);
        if (existingBook.length > 0) {
            return { success: false, message: `Another book with ISBN ${isbn} already exists.` };
        }
    }

    const sql = `
      UPDATE Books
      SET Title = ?, ISBN = ?, Genre = ?, YearOfPublication = ?, TotalCopies = ?, AvailableCopies = ?
      WHERE BookID = ?
    `;
    const params = [title, isbn || null, genre || null, yearNum, totalCopiesNum, newAvailableCopies, bookId];

    const result = await query<{ affectedRows: number }>(sql, params);

    if (result.affectedRows > 0) {
      console.log(`Book ${bookId} updated successfully.`);
      // Optionally revalidate path
      // revalidatePath('/admin/books');
      // revalidatePath(`/admin/books/edit/${bookId}`);
      return { success: true, message: "Book updated successfully." };
    } else {
      // This might happen if the bookId doesn't exist, though we fetched it earlier
      return { success: false, message: "Failed to update book. Book may no longer exist." };
    }
  } catch (error) {
    console.error(`Error updating book ${bookId}:`, error);
     let message = "Database error occurred during update.";
     if (error instanceof Error && error.message.includes('Duplicate entry') && error.message.includes('ISBN')) {
         message = `Another book with ISBN ${isbn} already exists.`;
     }
    return { success: false, message: message };
  }
}


export default function EditBookPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const [book, setBook] = useState<Book | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Loading state for fetching book
  const [isSubmitting, setIsSubmitting] = useState(false); // Loading state for form submission

  const bookId = Number(params.bookId);

  useEffect(() => {
    if (isNaN(bookId) || bookId <= 0) {
       toast({ title: "Error", description: "Invalid Book ID.", variant: "destructive" });
       router.push('/admin/books');
       return;
    }

    setIsLoading(true);
    getBookById(bookId)
      .then(fetchedBook => {
        if (fetchedBook) {
          setBook(fetchedBook);
        } else {
          toast({ title: "Error", description: "Book not found.", variant: "destructive" });
          router.push('/admin/books');
        }
      })
      .catch(error => {
          console.error("Fetch error:", error);
          toast({ title: "Error", description: "Failed to load book details.", variant: "destructive" });
          router.push('/admin/books');
      })
      .finally(() => setIsLoading(false));
  }, [bookId, router, toast]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!book) return; // Should not happen if book is loaded

    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    // Add current available copies to form data for server action validation
    formData.append('currentAvailableCopies', String(book.AvailableCopies));

    const result = await updateBookAction(bookId, formData);

    setIsSubmitting(false);

    if (result.success) {
      toast({
        title: "Success",
        description: result.message,
      });
      // Optionally refresh the book data after successful update
      // getBookById(bookId).then(setBook);
      router.push('/admin/books'); // Redirect back after success
      // router.refresh(); // Force refresh data on the target page
    } else {
      toast({
        title: "Error Updating Book",
        description: result.message,
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
       <div className="flex justify-center items-start min-h-screen p-4 md:p-8">
         <Card className="w-full max-w-2xl shadow-lg">
           <CardHeader>
             <Skeleton className="h-8 w-3/4 mb-2" />
             <Skeleton className="h-4 w-1/2" />
           </CardHeader>
           <CardContent className="space-y-4">
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div className="space-y-2"><Skeleton className="h-4 w-16 mb-1" /><Skeleton className="h-10 w-full" /></div>
                 <div className="space-y-2"><Skeleton className="h-4 w-12 mb-1" /><Skeleton className="h-10 w-full" /></div>
             </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div className="space-y-2"><Skeleton className="h-4 w-16 mb-1" /><Skeleton className="h-10 w-full" /></div>
                 <div className="space-y-2"><Skeleton className="h-4 w-28 mb-1" /><Skeleton className="h-10 w-full" /></div>
             </div>
             <div className="space-y-2"><Skeleton className="h-4 w-24 mb-1" /><Skeleton className="h-10 w-full" /></div>
           </CardContent>
           <CardFooter>
             <Skeleton className="h-10 w-full" />
           </CardFooter>
         </Card>
       </div>
    );
  }

  if (!book) {
     // This state should ideally be handled by the redirect in useEffect
     return <div className="p-8 text-center text-destructive">Book not found. Redirecting...</div>;
  }

  return (
    <div className="flex justify-center items-start min-h-screen p-4 md:p-8">
      <Card className="w-full max-w-2xl shadow-lg relative">
          <Link href="/admin/books" className="absolute top-4 left-4 text-muted-foreground hover:text-primary z-10">
            <ArrowLeft className="h-5 w-5 inline-block mr-1" /> Back to Books
          </Link>
        <CardHeader className="pt-12"> {/* Add padding top to avoid overlap with back button */}
          <CardTitle>Edit Book: {book.Title}</CardTitle>
          <CardDescription>Update the details for this book.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {/* Hidden input to pass current AvailableCopies needed for validation */}
            <input type="hidden" name="currentAvailableCopies" value={book.AvailableCopies} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label htmlFor="title">Title <span className="text-destructive">*</span></Label>
                    <Input id="title" name="title" defaultValue={book.Title} required disabled={isSubmitting} />
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="isbn">ISBN</Label>
                    <Input id="isbn" name="isbn" defaultValue={book.ISBN || ''} disabled={isSubmitting} />
                 </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="genre">Genre</Label>
                    <Input id="genre" name="genre" defaultValue={book.Genre || ''} disabled={isSubmitting} />
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="year">Publication Year</Label>
                    <Input id="year" name="year" type="number" defaultValue={book.YearOfPublication || ''} min="1000" max={new Date().getFullYear() + 1} disabled={isSubmitting} />
                 </div>
            </div>

             <div className="space-y-2">
                <Label htmlFor="totalCopies">Total Copies <span className="text-destructive">*</span></Label>
                 <Input id="totalCopies" name="totalCopies" type="number" defaultValue={book.TotalCopies} required min="0" disabled={isSubmitting} />
                 <p className="text-xs text-muted-foreground">
                     Currently Available: {book.AvailableCopies}. Adjusting Total Copies will affect Available Copies.
                 </p>
             </div>

             {/* Add fields for Author, Category, Branch selection later */}

          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating...</> : 'Update Book'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
