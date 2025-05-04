'use client'; // This component uses client-side state and form handling

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea"; // Assuming Textarea component exists for potential description field later
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { query } from '@/lib/db'; // Import the query function

// Server action to add a book to the database
async function addBookAction(formData: FormData): Promise<{ success: boolean; message: string; bookId?: number }> {
  'use server';

  const title = formData.get('title') as string;
  const isbn = formData.get('isbn') as string | null;
  const genre = formData.get('genre') as string | null;
  const year = formData.get('year') as string | null;
  const totalCopies = formData.get('totalCopies') as string;
  // Add AuthorID, CategoryID, BranchID later if using related tables

  // Basic Validation
  if (!title || !totalCopies) {
    return { success: false, message: "Title and Total Copies are required." };
  }

  const totalCopiesNum = parseInt(totalCopies, 10);
  if (isNaN(totalCopiesNum) || totalCopiesNum <= 0) {
     return { success: false, message: "Total Copies must be a positive number." };
  }

  const yearNum = year ? parseInt(year, 10) : null;
   if (year && (isNaN(yearNum) || yearNum < 1000 || yearNum > new Date().getFullYear() + 1)) { // Basic year validation
     return { success: false, message: "Please enter a valid publication year." };
   }

  try {
    // Ensure ISBN is unique if provided
    if (isbn) {
        const existingBook = await query<{ BookID: number }[]>('SELECT BookID FROM Books WHERE ISBN = ?', [isbn]);
        if (existingBook.length > 0) {
            return { success: false, message: `A book with ISBN ${isbn} already exists.` };
        }
    }

    const sql = `
      INSERT INTO Books (Title, ISBN, Genre, YearOfPublication, TotalCopies, AvailableCopies)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    // AvailableCopies initially equals TotalCopies
    const params = [title, isbn || null, genre || null, yearNum, totalCopiesNum, totalCopiesNum];

    const result = await query<{ insertId: number; affectedRows: number }>(sql, params);

    if (result.affectedRows > 0) {
      console.log(`Book added successfully with ID: ${result.insertId}`);
      // Optionally revalidate path if needed, though redirect handles refresh
      // revalidatePath('/admin/books');
      return { success: true, message: "Book added successfully.", bookId: result.insertId };
    } else {
      return { success: false, message: "Failed to add book to database." };
    }
  } catch (error) {
    console.error("Error adding book:", error);
     let message = "Database error occurred.";
     if (error instanceof Error && error.message.includes('Duplicate entry') && error.message.includes('ISBN')) {
         message = `A book with ISBN ${isbn} already exists.`;
     }
    return { success: false, message: message };
  }
}


export default function AddBookPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const result = await addBookAction(formData);

    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Success",
        description: result.message,
      });
      router.push('/admin/books'); // Redirect back to the book list
      // router.refresh(); // Optionally force a refresh if redirect doesn't update cache
    } else {
      toast({
        title: "Error Adding Book",
        description: result.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex justify-center items-start min-h-screen p-4 md:p-8">
      <Card className="w-full max-w-2xl shadow-lg">
         <Link href="/admin/books" className="absolute top-4 left-4 text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-5 w-5 inline-block mr-1" /> Back to Books
          </Link>
        <CardHeader>
          <CardTitle>Add New Book</CardTitle>
          <CardDescription>Enter the details for the new book.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label htmlFor="title">Title <span className="text-destructive">*</span></Label>
                    <Input id="title" name="title" placeholder="Book Title" required disabled={isLoading} />
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="isbn">ISBN</Label>
                    <Input id="isbn" name="isbn" placeholder="International Standard Book Number" disabled={isLoading} />
                 </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="genre">Genre</Label>
                    <Input id="genre" name="genre" placeholder="e.g., Fiction, Science, History" disabled={isLoading} />
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="year">Publication Year</Label>
                    <Input id="year" name="year" type="number" placeholder="e.g., 2023" min="1000" max={new Date().getFullYear() + 1} disabled={isLoading} />
                 </div>
            </div>

             <div className="space-y-2">
                <Label htmlFor="totalCopies">Total Copies <span className="text-destructive">*</span></Label>
                <Input id="totalCopies" name="totalCopies" type="number" placeholder="Number of copies" required min="1" disabled={isLoading} />
             </div>

             {/* Add fields for Author, Category, Branch selection later */}
             {/* Example:
             <div className="space-y-2">
                <Label htmlFor="authorId">Author</Label>
                <Select name="authorId"> ... options ... </Select>
             </div>
             */}

          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Adding Book...' : 'Add Book'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
