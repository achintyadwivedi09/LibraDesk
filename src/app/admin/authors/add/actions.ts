'use server';

import { query } from '@/lib/db'; // Import the query function
import { revalidatePath } from 'next/cache'; // Import revalidatePath

// Server action to add an author to the database
export async function addAuthorAction(formData: FormData): Promise<{ success: boolean; message: string; authorId?: number }> {
  const name = formData.get('name') as string;
  const biography = formData.get('biography') as string | null;

  // Basic Validation
  if (!name || name.trim().length === 0) {
    return { success: false, message: "Author Name is required." };
  }

  try {
    // Check if author already exists (optional, based on name)
    const existingAuthor = await query<{ AuthorID: number }[]>('SELECT AuthorID FROM Authors WHERE Name = ?', [name.trim()]);
    if (existingAuthor.length > 0) {
        return { success: false, message: `An author with the name "${name.trim()}" already exists.` };
    }

    const sql = `
      INSERT INTO Authors (Name, Biography)
      VALUES (?, ?)
    `;
    const params = [name.trim(), biography?.trim() || null];

    const result = await query<{ insertId: number; affectedRows: number }>(sql, params);

    if (result.affectedRows > 0) {
      console.log(`Author added successfully with ID: ${result.insertId}`);
      // Revalidate the authors list page
      revalidatePath('/admin/authors');
      return { success: true, message: "Author added successfully.", authorId: result.insertId };
    } else {
      return { success: false, message: "Failed to add author to database." };
    }
  } catch (error) {
    console.error("Error adding author:", error);
     let message = "Database error occurred.";
     if (error instanceof Error && error.message.includes('Duplicate entry') && error.message.includes('Name')) {
         message = `An author with the name "${name.trim()}" already exists.`;
     }
    return { success: false, message: message };
  }
}
