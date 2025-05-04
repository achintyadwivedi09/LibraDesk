'use server';

import { query } from '@/lib/db'; // Import the query function
import { revalidatePath } from 'next/cache'; // Import revalidatePath

// Server action to add a book to the database
export async function addBookAction(formData: FormData): Promise<{ success: boolean; message: string; bookId?: number }> {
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
      // Revalidate the books list page
      revalidatePath('/admin/books');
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
