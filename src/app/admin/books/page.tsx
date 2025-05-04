'use server'; // This component fetches data on the server

import { query } from '@/lib/db';
import type { Book } from '@/types';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, PlusCircle, Search, Trash2, Edit } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { Input } from '@/components/ui/input'; // Import Input

// Dummy Search/Filter state - Implement search functionality later
// const [searchTerm, setSearchTerm] = useState('');

// Function to fetch books from the database
async function getBooks(searchTerm?: string): Promise<Book[]> {
  let sql = `
    SELECT
      b.BookID, b.Title, b.Genre, b.ISBN, b.YearOfPublication,
      b.TotalCopies, b.AvailableCopies, b.BranchID, b.AuthorID, b.CategoryID,
      b.CreatedAt, b.UpdatedAt
      -- Optionally join Authors and Categories if needed for display
      -- , a.Name as AuthorName, c.Name as CategoryName
    FROM Books b
    -- LEFT JOIN Authors a ON b.AuthorID = a.AuthorID
    -- LEFT JOIN Categories c ON b.CategoryID = c.CategoryID
  `;
  const params: (string | number)[] = [];

  if (searchTerm) {
    sql += ` WHERE b.Title LIKE ? OR b.ISBN LIKE ?`; // Add more fields like Author, Genre if needed
    params.push(`%${searchTerm}%`, `%${searchTerm}%`);
  }

  sql += ` ORDER BY b.Title ASC`; // Or b.CreatedAt DESC, etc.

  try {
    const books = await query<Book[]>(sql, params);
    // Ensure Date fields are correctly handled if needed (MySQL driver usually does this)
    return books.map(book => ({
        ...book,
        CreatedAt: new Date(book.CreatedAt),
        UpdatedAt: new Date(book.UpdatedAt),
    }));
  } catch (error) {
    console.error("Failed to fetch books:", error);
    return []; // Return empty array on error
  }
}

// Placeholder function for deleting a book - Implement actual deletion logic
async function deleteBookAction(bookId: number) {
    'use server'; // Server action
    console.log(`Attempting to delete book with ID: ${bookId}`);
    try {
        // Check for active loans before deleting
        const loans = await query<{ LoanID: number }[]>('SELECT LoanID FROM Loans WHERE BookID = ? AND Status = ?', [bookId, 'borrowed']);
        if (loans.length > 0) {
            console.error(`Cannot delete book ${bookId}: It has active loans.`);
            // Optionally, use revalidatePath and redirect with an error message
            // Or return an error object
             return { success: false, message: "Cannot delete book with active loans." };
        }

        // Check for active reservations
         const reservations = await query<{ ReservationID: number }[]>('SELECT ReservationID FROM Reservations WHERE BookID = ? AND Status = ?', [bookId, 'active']);
        if (reservations.length > 0) {
            console.error(`Cannot delete book ${bookId}: It has active reservations.`);
             return { success: false, message: "Cannot delete book with active reservations." };
        }

        // Proceed with deletion if no active loans or reservations
        const result = await query<{ affectedRows: number }>('DELETE FROM Books WHERE BookID = ?', [bookId]);
        if (result.affectedRows > 0) {
            console.log(`Book ${bookId} deleted successfully.`);
            // Revalidate the path to update the UI
            // revalidatePath('/admin/books'); // Need to import revalidatePath from next/cache
             return { success: true, message: "Book deleted successfully." };
        } else {
            console.error(`Failed to delete book ${bookId}: Book not found.`);
             return { success: false, message: "Book not found." };
        }
    } catch (error) {
        console.error(`Error deleting book ${bookId}:`, error);
        return { success: false, message: "Database error during deletion." };
    }
    // Add revalidation and redirect or toast message
}


export default async function AdminBooksPage({
    searchParams,
}: {
    searchParams?: { query?: string };
}) {
  const searchTerm = searchParams?.query || '';
  const books = await getBooks(searchTerm);

  return (
    <div className="flex flex-col gap-4 p-4 md:p-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Book Management</h1>
           <div className="flex items-center gap-2">
             {/* Search Form */}
             <form action="/admin/books" method="GET" className="flex items-center gap-2">
                 <Input
                    type="search"
                    name="query"
                    placeholder="Search books..."
                    defaultValue={searchTerm}
                    className="w-64"
                    aria-label="Search books"
                 />
                 <Button type="submit" size="icon" variant="outline">
                    <Search className="h-4 w-4" />
                 </Button>
             </form>
            <Button asChild size="sm" className="gap-1">
              <Link href="/admin/books/add">
                <PlusCircle className="h-4 w-4" />
                Add Book
              </Link>
            </Button>
           </div>
        </div>

      <Card>
        <CardHeader>
          <CardTitle>All Books</CardTitle>
          <CardDescription>Manage all the books in the library system.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead className="hidden md:table-cell">ISBN</TableHead>
                <TableHead className="hidden md:table-cell">Genre</TableHead>
                <TableHead className="hidden lg:table-cell">Year</TableHead>
                <TableHead>Copies (Avail/Total)</TableHead>
                <TableHead className="hidden lg:table-cell">Added On</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {books.length > 0 ? (
                books.map((book) => (
                  <TableRow key={book.BookID}>
                    <TableCell className="font-medium">{book.Title}</TableCell>
                    <TableCell className="hidden md:table-cell">{book.ISBN || 'N/A'}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline">{book.Genre || 'Uncategorized'}</Badge>
                    </TableCell>
                     <TableCell className="hidden lg:table-cell">{book.YearOfPublication || 'N/A'}</TableCell>
                    <TableCell>
                       <Badge variant={book.AvailableCopies > 0 ? 'default' : 'destructive'} className="bg-opacity-75">
                           {book.AvailableCopies} / {book.TotalCopies}
                       </Badge>
                    </TableCell>
                     <TableCell className="hidden lg:table-cell">{book.CreatedAt.toLocaleDateString()}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem asChild>
                            <Link href={`/admin/books/edit/${book.BookID}`} className="flex items-center gap-2 cursor-pointer">
                              <Edit className="h-4 w-4"/> Edit
                            </Link>
                           </DropdownMenuItem>
                          {/* TODO: Implement Delete Confirmation Dialog */}
                           <DropdownMenuItem
                                className="text-destructive flex items-center gap-2 cursor-pointer"
                                onClick={async () => {
                                    // Consider adding a confirmation dialog here
                                    const confirmDelete = confirm(`Are you sure you want to delete "${book.Title}"? This action cannot be undone.`);
                                    if (confirmDelete) {
                                        const result = await deleteBookAction(book.BookID);
                                        // TODO: Show toast message based on result.success and result.message
                                        // Requires implementing toast system accessible from server actions or client-side handling
                                         if (!result.success) {
                                            alert(result.message); // Simple alert for now
                                        } else {
                                             // Trigger a page refresh or revalidation if not handled automatically
                                             window.location.reload(); // Simple refresh for MVP
                                        }
                                    }
                                }}
                           >
                               <Trash2 className="h-4 w-4"/> Delete
                           </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                 <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      {searchTerm ? `No books found matching "${searchTerm}".` : "No books available."}
                    </TableCell>
                 </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter>
          <div className="text-xs text-muted-foreground">
            Showing <strong>{books.length}</strong> {books.length === 1 ? 'book' : 'books'}.
             {/* Add pagination controls here if needed */}
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
