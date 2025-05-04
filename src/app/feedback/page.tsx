'use client'; // Client component for form interaction

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation'; // Potentially redirect after submission
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // For optional rating
import { useToast } from "@/hooks/use-toast";
import { MessageSquareQuote, Star, Loader2 } from 'lucide-react';
import { query } from '@/lib/db'; // Import query function

// --- Server Action to Submit Feedback ---
async function submitFeedbackAction(userId: number, formData: FormData): Promise<{ success: boolean; message: string }> {
    'use server';

    if (isNaN(userId) || userId <= 0) {
        return { success: false, message: "Invalid user ID. Please log in." };
    }

    const comment = formData.get('comment') as string;
    const ratingStr = formData.get('rating') as string | null; // Rating is optional
    // const bookIdStr = formData.get('bookId') as string | null; // Optional: Link feedback to a specific book

    if (!comment || comment.trim().length === 0) {
        return { success: false, message: "Feedback comment cannot be empty." };
    }

    let rating: number | null = null;
    if (ratingStr) {
        rating = parseInt(ratingStr, 10);
        if (isNaN(rating) || rating < 1 || rating > 5) {
             return { success: false, message: "Invalid rating value. Please select 1-5 stars." };
        }
    }

    // let bookId: number | null = null;
    // if (bookIdStr) {
    //     bookId = parseInt(bookIdStr, 10);
    //     if (isNaN(bookId)) {
    //          return { success: false, message: "Invalid Book ID provided." };
    //     }
    //     // Optional: Verify bookId exists in DB
    // }

    try {
        const sql = `
            INSERT INTO Feedback (UserID, Rating, Comment, FeedbackDate)
            VALUES (?, ?, ?, NOW())
        `;
        // Add BookID if linking feedback to books: (UserID, BookID, Rating, Comment, FeedbackDate) VALUES (?, ?, ?, ?, NOW())
        // Add bookId to params if used
        const params = [userId, rating, comment.trim()];

        const result = await query<{ insertId: number; affectedRows: number }>(sql, params);

        if (result.affectedRows > 0) {
            console.log(`Feedback submitted successfully with ID: ${result.insertId} by User ${userId}`);
            return { success: true, message: "Thank you for your feedback!" };
        } else {
            return { success: false, message: "Failed to submit feedback." };
        }

    } catch (error) {
        console.error("Error submitting feedback:", error);
        return { success: false, message: "A database error occurred while submitting feedback." };
    }
}


// --- Main Page Component ---
export default function FeedbackPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [rating, setRating] = useState<string>(""); // State for controlled Select

   // Placeholder for logged-in user ID
  const loggedInUserId = 1; // << --- !!! REPLACE WITH ACTUAL USER ID !!!

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
     if (!loggedInUserId) {
        toast({title: "Authentication Error", description: "Please log in to submit feedback.", variant: "destructive"});
        router.push('/user/dashboard'); // Redirect to dashboard as login page is removed
        return;
    }
    setIsLoading(true);
    const formData = new FormData(event.currentTarget);
    // Ensure rating value from state is included if Select is controlled
    formData.set('rating', rating); // Use the state value

    const result = await submitFeedbackAction(loggedInUserId, formData);
    setIsLoading(false);

    if (result.success) {
      toast({ title: "Feedback Submitted", description: result.message });
      // Optionally clear the form or redirect
      // event.currentTarget.reset();
      // setRating(""); // Reset rating state
       router.push('/user/dashboard'); // Redirect to dashboard after submission
    } else {
      toast({ title: "Submission Failed", description: result.message, variant: "destructive" });
    }
  };

  return (
    <div className="flex justify-center items-start min-h-screen p-4 md:p-8">
      <Card className="w-full max-w-xl shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquareQuote className="h-6 w-6 text-primary" /> Submit Feedback
          </CardTitle>
          <CardDescription>
            We value your opinion! Let us know about your experience or suggest improvements.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {/* Optional: Add Select dropdown to choose a specific book */}
            {/* <div className="space-y-2">
                 <Label htmlFor="bookId">Related Book (Optional)</Label>
                 <Select name="bookId">...</Select>
             </div> */}

            <div className="space-y-2">
              <Label htmlFor="rating">Rating (Optional)</Label>
              <Select name="rating" value={rating} onValueChange={setRating} disabled={isLoading}>
                <SelectTrigger id="rating">
                  <SelectValue placeholder="Select a rating (1-5 stars)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">⭐⭐⭐⭐⭐ (Excellent)</SelectItem>
                  <SelectItem value="4">⭐⭐⭐⭐ (Good)</SelectItem>
                  <SelectItem value="3">⭐⭐⭐ (Average)</SelectItem>
                  <SelectItem value="2">⭐⭐ (Fair)</SelectItem>
                  <SelectItem value="1">⭐ (Poor)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="comment">Comment <span className="text-destructive">*</span></Label>
              <Textarea
                id="comment"
                name="comment"
                placeholder="Please share your thoughts..."
                className="min-h-[120px]"
                required
                disabled={isLoading}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...</> : 'Submit Feedback'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
