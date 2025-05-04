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
// Updated to match 'feedback' schema
async function submitFeedbackAction(userId: number, formData: FormData): Promise<{ success: boolean; message: string }> {
    'use server';

    if (isNaN(userId) || userId <= 0) {
        return { success: false, message: "Invalid user ID. Please log in." };
    }

    const comment = formData.get('comments') as string | null; // Field name is 'Comments' in schema
    const ratingStr = formData.get('rating') as string | null; // Rating is optional
    const bookId = formData.get('bookId') as string | null; // Optional: BookID is varchar(10)

    // Comment can be null based on schema, but we might require it application-side
    if (!comment || comment.trim().length === 0) {
        // return { success: false, message: "Feedback comment cannot be empty." }; // Uncomment if comment is required
    }

    let rating: number | null = null;
    if (ratingStr) {
        rating = parseInt(ratingStr, 10);
        if (isNaN(rating) || rating < 1 || rating > 5) {
             return { success: false, message: "Invalid rating value. Please select 1-5 stars." };
        }
    }

    // FeedbackID is varchar(10) and likely needs a generation strategy (e.g., prefix + sequence)
    // This example assumes it's handled elsewhere or not required for INSERT if auto-gen trigger exists.
    // If you need to generate it here, implement that logic.
    // For now, we'll omit it from the INSERT and assume DB handles it or it's not needed for INSERT.

    const feedbackDate = new Date().toISOString().split('T')[0]; // Format YYYY-MM-DD for DATE type

    try {
        // --- Match schema: Use `feedback` table, `UserID`, `BookID`, `Rating`, `Comments`, `Date` ---
        const sql = `
            INSERT INTO feedback (UserID, BookID, Rating, Comments, Date)
            VALUES (?, ?, ?, ?, ?)
        `;
        const params = [userId, bookId || null, rating, comment?.trim() || null, feedbackDate];

        const result = await query<{ insertId: number; affectedRows: number }>(sql, params); // insertId might not be relevant if FeedbackID is not auto-increment INT

        if (result.affectedRows > 0) {
            // We don't get an insertId if FeedbackID is varchar and not returned
            console.log(`Feedback submitted successfully by User ${userId}`);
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
  const [comment, setComment] = useState(""); // State for controlled Textarea

   // Placeholder for logged-in user ID
  const loggedInUserId = 1; // << --- !!! REPLACE WITH ACTUAL USER ID !!!

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
     if (!loggedInUserId) {
        toast({title: "Authentication Error", description: "Please log in to submit feedback.", variant: "destructive"});
        router.push('/user/login'); // Redirect to login page
        return;
    }
    setIsLoading(true);
    const formData = new FormData();
    // Append data from state to FormData
    formData.append('rating', rating);
    formData.append('comments', comment); // Use 'comments' to match schema field name
    // formData.append('bookId', selectedBookId); // Add if book selection is implemented

    const result = await submitFeedbackAction(loggedInUserId, formData);
    setIsLoading(false);

    if (result.success) {
      toast({ title: "Feedback Submitted", description: result.message });
      // Clear the form
      setRating("");
      setComment("");
      // Optionally redirect
      // router.push('/user/dashboard');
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
                 <Select name="bookId">...</Select> // Needs options populated
             </div> */}

            <div className="space-y-2">
              <Label htmlFor="rating">Rating (Optional)</Label>
              <Select name="rating" value={rating} onValueChange={setRating} disabled={isLoading}>
                <SelectTrigger id="rating">
                  <SelectValue placeholder="Select a rating (1-5 stars)" />
                </SelectTrigger>
                <SelectContent>
                   <SelectItem value="">No rating</SelectItem> {/* Option for no rating */}
                  <SelectItem value="5">⭐⭐⭐⭐⭐ (Excellent)</SelectItem>
                  <SelectItem value="4">⭐⭐⭐⭐ (Good)</SelectItem>
                  <SelectItem value="3">⭐⭐⭐ (Average)</SelectItem>
                  <SelectItem value="2">⭐⭐ (Fair)</SelectItem>
                  <SelectItem value="1">⭐ (Poor)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              {/* Changed label and name to 'comments' */}
              <Label htmlFor="comments">Comment</Label>
              <Textarea
                id="comments"
                name="comments"
                placeholder="Please share your thoughts..."
                className="min-h-[120px]"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                // required // Make optional if schema allows null Comments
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
