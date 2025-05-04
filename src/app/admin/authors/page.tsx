'use server'; // Fetch data on the server

import { query } from '@/lib/db';
import type { Author } from '@/types'; // Assume Author type exists
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MoreHorizontal, PlusCircle, Search, Trash2, Edit, UserCircle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { Input } from '@/components/ui/input';
// import DeleteConfirmationDialog from '@/components/shared/delete-confirmation-dialog'; // Assuming this component exists
import { revalidatePath } from 'next/cache'; // For revalidating after delete/add/edit

// Function to fetch authors from the database
async function getAuthors(searchTerm?: string): Promise<Author[]> {
  let sql = `SELECT AuthorID, Name, Biography, CreatedAt, UpdatedAt FROM Authors`;
  const params: string[] = [];

  if (searchTerm) {
    sql += ` WHERE Name LIKE ? OR Biography LIKE ?`;
    params.push(`%${searchTerm}%`, `%${searchTerm}%`);
  }

  sql += ` ORDER BY Name ASC`;

  try {
    const authors = await query<Author[]>(sql, params);
    return authors.map(author => ({
      ...author,
      CreatedAt: new Date(author.CreatedAt),
      UpdatedAt: new Date(author.UpdatedAt),
    }));
  } catch (error) {
    console.error("Failed to fetch authors:", error);
    return []; // Return empty array on error
  }
}

// Server Action for deleting an author
async function deleteAuthorAction(authorId: number): Promise<{ success: boolean; message: string }> {
    'use server';
    console.log(`Attempting to delete author with ID: ${authorId}`);
    try {
        // Check if author has associated books
        const books = await query<{ BookID: number }[]>('SELECT BookID FROM Books WHERE AuthorID = ?', [authorId]);
        if (books.length > 0) {
            console.error(`Cannot delete author ${authorId}: Author has ${books.length} associated book(s).`);
             // Option 1: Return error
             return { success: false, message: `Cannot delete author with associated books. Please reassign or delete the books first.` };
             // Option 2: Set AuthorID to NULL in Books table (if schema allows)
             // await query('UPDATE Books SET AuthorID = NULL WHERE AuthorID = ?', [authorId]);
        }

        // Proceed with deletion
        const result = await query<{ affectedRows: number }>('DELETE FROM Authors WHERE AuthorID = ?', [authorId]);
        if (result.affectedRows > 0) {
            console.log(`Author ${authorId} deleted successfully.`);
            revalidatePath('/admin/authors'); // Revalidate the path to update the UI
            return { success: true, message: "Author deleted successfully." };
        } else {
            console.error(`Failed to delete author ${authorId}: Author not found.`);
            return { success: false, message: "Author not found." };
        }
    } catch (error) {
        console.error(`Error deleting author ${authorId}:`, error);
        return { success: false, message: "Database error during deletion." };
    }
}

// Client Component for Delete Confirmation (Simplified Inline for now)
// A proper implementation would use a ShadCN Dialog/AlertDialog
function DeleteAuthorButton({ authorId, authorName }: { authorId: number; authorName: string }) {
    'use client';
    const [isDeleting, setIsDeleting] = React.useState(false);

    const handleDelete = async () => {
        const confirmDelete = confirm(`Are you sure you want to delete the author "${authorName}"? This action cannot be undone.`);
        if (confirmDelete) {
            setIsDeleting(true);
            const result = await deleteAuthorAction(authorId);
            setIsDeleting(false);
            if (!result.success) {
                alert(result.message); // Simple alert for now, use toast in full app
            }
            // Revalidation should handle UI update
        }
    };

    return (
        <DropdownMenuItem
            className="text-destructive flex items-center gap-2 cursor-pointer"
            onClick={handleDelete}
            disabled={isDeleting}
            onSelect={(e) => e.preventDefault()} // prevent default closing
        >
            {isDeleting ? (
                <><Search className="h-4 w-4 animate-spin" /> Deleting...</>
            ) : (
                <><Trash2 className="h-4 w-4" /> Delete</>
            )}
        </DropdownMenuItem>
    );
}


export default async function AdminAuthorsPage({
    searchParams,
}: {
    searchParams?: { query?: string };
}) {
  const searchTerm = searchParams?.query || '';
  const authors = await getAuthors(searchTerm);

  return (
    <div className="flex flex-col gap-4 p-4 md:p-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold flex items-center gap-2"> <UserCircle className="h-6 w-6" /> Author Management</h1>
           <div className="flex items-center gap-2">
             {/* Search Form */}
             <form action="/admin/authors" method="GET" className="flex items-center gap-2">
                 <Input
                    type="search"
                    name="query"
                    placeholder="Search authors..."
                    defaultValue={searchTerm}
                    className="w-64"
                    aria-label="Search authors"
                 />
                 <Button type="submit" size="icon" variant="outline">
                    <Search className="h-4 w-4" />
                 </Button>
             </form>
            <Button asChild size="sm" className="gap-1">
              <Link href="/admin/authors/add">
                <PlusCircle className="h-4 w-4" />
                Add Author
              </Link>
            </Button>
           </div>
        </div>

      <Card>
        <CardHeader>
          <CardTitle>All Authors</CardTitle>
          <CardDescription>Manage authors in the library system.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden md:table-cell">Biography (Excerpt)</TableHead>
                <TableHead className="hidden lg:table-cell">Added On</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {authors.length > 0 ? (
                authors.map((author) => (
                  <TableRow key={author.AuthorID}>
                    <TableCell className="font-medium">{author.Name}</TableCell>
                    <TableCell className="hidden md:table-cell max-w-xs truncate">
                        {author.Biography || <span className="text-muted-foreground italic">N/A</span>}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{author.CreatedAt.toLocaleDateString()}</TableCell>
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
                            <Link href={`/admin/authors/edit/${author.AuthorID}`} className="flex items-center gap-2 cursor-pointer">
                              <Edit className="h-4 w-4"/> Edit
                            </Link>
                           </DropdownMenuItem>
                          <DeleteAuthorButton authorId={author.AuthorID} authorName={author.Name} />
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                 <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      {searchTerm ? `No authors found matching "${searchTerm}".` : "No authors available."}
                    </TableCell>
                 </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter>
          <div className="text-xs text-muted-foreground">
            Showing <strong>{authors.length}</strong> {authors.length === 1 ? 'author' : 'authors'}.
             {/* Add pagination controls here if needed */}
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
