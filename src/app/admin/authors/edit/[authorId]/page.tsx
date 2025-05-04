'use client'; // This component uses client-side state and form handling

import { useState, useEffect, type FormEvent } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { query } from '@/lib/db';
import type { Author } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { revalidatePath } from 'next/cache'; // Import if needed for server action

// Server action to fetch a single author by ID
async function getAuthorById(authorId: number): Promise<Author | null> {
  'use server';
  if (isNaN(authorId) || authorId <= 0) return null;

  try {
    const sql = `
        SELECT AuthorID, Name, Biography, CreatedAt, UpdatedAt
        FROM Authors
        WHERE AuthorID = ?
    `;
    const authors = await query<Author[]>(sql, [authorId]);

    if (authors.length > 0) {
         const author = authors[0];
         // Ensure dates are Date objects (usually handled by mysql2 driver)
         return {
             ...author,
             CreatedAt: new Date(author.CreatedAt),
             UpdatedAt: new Date(author.UpdatedAt),
         };
    } else {
      return null;
    }
  } catch (error) {
    console.error(`Error fetching author with ID ${authorId}:`, error);
    return null;
  }
}

// Server action to update an author
async function updateAuthorAction(authorId: number, formData: FormData): Promise<{ success: boolean; message: string }> {
  'use server';

  if (isNaN(authorId) || authorId <= 0) {
    return { success: false, message: "Invalid Author ID." };
  }

  const name = formData.get('name') as string;
  const biography = formData.get('biography') as string | null;

  // Basic Validation
  if (!name || name.trim().length === 0) {
    return { success: false, message: "Author Name is required." };
  }

  try {
     // Check if name is changing and if the new name is taken
     const currentAuthor = await query<{ Name: string }[]>('SELECT Name FROM Authors WHERE AuthorID = ?', [authorId]);
     if (currentAuthor.length === 0) return { success: false, message: "Author not found for update." };

     if (currentAuthor[0].Name !== name.trim()) {
         const existingAuthor = await query<{ AuthorID: number }[]>('SELECT AuthorID FROM Authors WHERE Name = ? AND AuthorID != ?', [name.trim(), authorId]);
         if (existingAuthor.length > 0) {
             return { success: false, message: `Another author with the name "${name.trim()}" already exists.` };
         }
     }

    const sql = `
      UPDATE Authors
      SET Name = ?, Biography = ?
      WHERE AuthorID = ?
    `;
    const params = [name.trim(), biography?.trim() || null, authorId];

    const result = await query<{ affectedRows: number }>(sql, params);

    if (result.affectedRows > 0) {
      console.log(`Author ${authorId} updated successfully.`);
      // Revalidate the authors list page and edit page
      revalidatePath('/admin/authors');
      revalidatePath(`/admin/authors/edit/${authorId}`);
      return { success: true, message: "Author updated successfully." };
    } else {
      // This might happen if the authorId doesn't exist
      return { success: false, message: "Failed to update author. Author may no longer exist or no changes were made." };
    }
  } catch (error) {
    console.error(`Error updating author ${authorId}:`, error);
     let message = "Database error occurred during update.";
     if (error instanceof Error && error.message.includes('Duplicate entry') && error.message.includes('Name')) {
         message = `Another author with the name "${name.trim()}" already exists.`;
     }
    return { success: false, message: message };
  }
}


export default function EditAuthorPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const [author, setAuthor] = useState<Author | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Loading state for fetching
  const [isSubmitting, setIsSubmitting] = useState(false); // Loading state for form submission

  const authorId = Number(params.authorId);

  useEffect(() => {
    if (isNaN(authorId) || authorId <= 0) {
       toast({ title: "Error", description: "Invalid Author ID.", variant: "destructive" });
       router.push('/admin/authors');
       return;
    }

    setIsLoading(true);
    getAuthorById(authorId)
      .then(fetchedAuthor => {
        if (fetchedAuthor) {
          setAuthor(fetchedAuthor);
        } else {
          toast({ title: "Error", description: "Author not found.", variant: "destructive" });
          router.push('/admin/authors');
        }
      })
      .catch(error => {
          console.error("Fetch error:", error);
          toast({ title: "Error", description: "Failed to load author details.", variant: "destructive" });
          router.push('/admin/authors');
      })
      .finally(() => setIsLoading(false));
  }, [authorId, router, toast]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!author) return;

    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const result = await updateAuthorAction(authorId, formData);

    setIsSubmitting(false);

    if (result.success) {
      toast({
        title: "Success",
        description: result.message,
      });
      router.push('/admin/authors'); // Redirect back after success
    } else {
      toast({
        title: "Error Updating Author",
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
             <div className="space-y-2"><Skeleton className="h-4 w-16 mb-1" /><Skeleton className="h-10 w-full" /></div>
             <div className="space-y-2"><Skeleton className="h-4 w-24 mb-1" /><Skeleton className="h-24 w-full" /></div>
           </CardContent>
           <CardFooter>
             <Skeleton className="h-10 w-full" />
           </CardFooter>
         </Card>
       </div>
    );
  }

  if (!author) {
     return <div className="p-8 text-center text-destructive">Author not found. Redirecting...</div>;
  }

  return (
    <div className="flex justify-center items-start min-h-screen p-4 md:p-8">
      <Card className="w-full max-w-2xl shadow-lg relative">
          <Link href="/admin/authors" className="absolute top-4 left-4 text-muted-foreground hover:text-primary z-10">
            <ArrowLeft className="h-5 w-5 inline-block mr-1" /> Back to Authors
          </Link>
        <CardHeader className="pt-12"> {/* Padding top */}
          <CardTitle>Edit Author: {author.Name}</CardTitle>
          <CardDescription>Update the details for this author.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
             <div className="space-y-2">
                <Label htmlFor="name">Author Name <span className="text-destructive">*</span></Label>
                <Input id="name" name="name" defaultValue={author.Name} required disabled={isSubmitting} />
             </div>
             <div className="space-y-2">
                <Label htmlFor="biography">Biography (Optional)</Label>
                <Textarea
                    id="biography"
                    name="biography"
                    defaultValue={author.Biography || ''}
                    className="min-h-[100px]"
                    disabled={isSubmitting}
                 />
             </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating...</> : 'Update Author'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
