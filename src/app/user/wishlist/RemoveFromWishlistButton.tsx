'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { query } from '@/lib/db'; // Import query function
import { Loader2, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation'; // Import useRouter for refresh

// --- Server Action to Remove from Wishlist ---
// Updated to match 'wishlist' schema
async function removeFromWishlistAction(wishlistItemId: number): Promise<{ success: boolean; message: string }> {
  'use server';

  if (isNaN(wishlistItemId) || wishlistItemId <= 0) {
    return { success: false, message: "Invalid wishlist item ID." };
  }

  console.log(`Attempting to remove wishlist item ID: ${wishlistItemId}`);

  try {
    // Optional: Verify the item belongs to the logged-in user before deleting
    // const userId = getUserIdFromSession(); // Replace with actual auth logic
    // const itemCheck = await query("SELECT UserID FROM wishlist WHERE WishlistID = ?", [wishlistItemId]);
    // if (itemCheck.length === 0 || itemCheck[0].UserID !== userId) {
    //    return { success: false, message: "Item not found or permission denied." };
    // }

    // --- Match schema: Use `wishlist` table and `WishlistID` ---
    const result = await query<{ affectedRows: number }>(
      'DELETE FROM wishlist WHERE WishlistID = ?', // Correct table and PK name
      [wishlistItemId]
    );

    if (result.affectedRows > 0) {
      console.log(`Wishlist item ${wishlistItemId} removed successfully.`);
      // Revalidate the path to update the UI
      // revalidatePath('/user/wishlist');
      return { success: true, message: "Book removed from wishlist." };
    } else {
      console.warn(`Failed to remove wishlist item ${wishlistItemId}. Item might not exist.`);
      return { success: false, message: "Failed to remove item. It might have already been removed." };
    }
  } catch (error) {
    console.error(`Error removing wishlist item ${wishlistItemId}:`, error);
    return { success: false, message: "Database error occurred while removing the item." };
  }
}


// --- Client Component ---
interface RemoveFromWishlistButtonProps {
  wishlistItemId: number;
}

export default function RemoveFromWishlistButton({ wishlistItemId }: RemoveFromWishlistButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter(); // Use router for refresh

  const handleRemove = async () => {
    // Optional: Confirmation dialog
    // const confirmRemove = confirm("Are you sure you want to remove this book from your wishlist?");
    // if (!confirmRemove) return;

    setIsLoading(true);
    const result = await removeFromWishlistAction(wishlistItemId);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Success",
        description: result.message,
      });
      // Refresh the current page to show the updated wishlist
      router.refresh();
    } else {
      toast({
        title: "Removal Failed",
        description: result.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Button
      variant="ghost" // Use ghost variant for a less intrusive action button
      size="icon" // Make it an icon button
      onClick={handleRemove}
      disabled={isLoading}
      className="text-muted-foreground hover:text-destructive"
      aria-label="Remove from wishlist"
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Trash2 className="h-4 w-4" />
      )}
    </Button>
  );
}
