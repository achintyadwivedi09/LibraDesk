'use server'; // Server component to fetch feedback

import { query } from '@/lib/db';
import type { Feedback } from '@/types'; // Import Feedback type
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Star, MessageSquareQuote, User, Calendar, Book } from "lucide-react"; // Added Book
import { format, isValid } from 'date-fns'; // Added isValid
import Link from 'next/link'; // Optional: Link to user or book

// --- Server Action to Fetch All Feedback ---
// Updated joins and fields for schema
async function getAllFeedback(): Promise<(Feedback & { UserName?: string; BookTitle?: string })[]> {
  // --- Match schema: Join `feedback`, `user`, `book`. Select correct fields. ---
  const sql = `
    SELECT
      f.FeedbackID, f.UserID, f.BookID, f.Rating, f.Comments, f.Date,
      u.Name as UserName, -- Use Name from user table
      b.Title as BookTitle
    FROM feedback f
    LEFT JOIN user u ON f.UserID = u.UserId -- Join user table (LEFT JOIN if UserID can be null)
    LEFT JOIN book b ON f.BookID = b.BookID -- Left join in case feedback is not about a specific book
    ORDER BY f.Date DESC
  `;

  try {
    // Update result type based on SELECTed fields
    const feedbackItems = await query<(Omit<Feedback, 'Date'> & { Date: string | Date, UserName?: string; BookTitle?: string })[]>(sql);
    return feedbackItems.map(item => ({
      ...item,
      // Ensure Date is a valid Date object
      Date: isValid(new Date(item.Date)) ? new Date(item.Date) : new Date(), // Default if invalid
    }));
  } catch (error) {
    console.error(`Failed to fetch feedback:`, error);
    return [];
  }
}

// Helper to display stars
function RatingStars({ rating }: { rating: number | null | undefined }) {
  if (rating === null || rating === undefined || rating < 1 || rating > 5) {
    return <span className="text-muted-foreground italic">No rating</span>;
  }
  const fullStars = Math.floor(rating);
  const emptyStars = 5 - fullStars;

  return (
    <div className="flex items-center">
      {[...Array(fullStars)].map((_, i) => (
        <Star key={`full-${i}`} className="h-4 w-4 fill-yellow-400 text-yellow-500" />
      ))}
      {[...Array(emptyStars)].map((_, i) => (
        <Star key={`empty-${i}`} className="h-4 w-4 text-muted-foreground" />
      ))}
       <span className="ml-1 text-xs font-medium">({rating}/5)</span>
    </div>
  );
}


// --- Main Page Component ---
export default async function AdminFeedbackPage() {
  const feedbackList = await getAllFeedback();

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
         <MessageSquareQuote className="h-7 w-7 text-primary"/> User Feedback
      </h1>

      <Card>
        <CardHeader>
          <CardTitle>All Submitted Feedback</CardTitle>
          <CardDescription>Review feedback and ratings submitted by users.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[150px]">Date</TableHead>
                <TableHead className="w-[150px]">User</TableHead>
                <TableHead className="w-[200px]">Book (Optional)</TableHead> {/* Keep Book column */}
                <TableHead className="w-[150px]">Rating</TableHead>
                <TableHead>Comment</TableHead>
                 {/* Optional: Actions Column */}
                 {/* <TableHead className="text-right">Action</TableHead> */}
              </TableRow>
            </TableHeader>
            <TableBody>
              {feedbackList.length > 0 ? (
                feedbackList.map((item) => (
                  <TableRow key={item.FeedbackID}> {/* Use FeedbackID */}
                    <TableCell>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3"/> {isValid(item.Date) ? format(item.Date, 'PPp') : 'Invalid Date'} {/* Use Date */}
                        </div>
                    </TableCell>
                    <TableCell>
                         <div className="flex items-center gap-1 font-medium">
                            <User className="h-3 w-3"/> {item.UserName || 'Unknown User'} {/* Use UserName */}
                         </div>
                         {/* Optional Link to user profile - Adjust href if needed */}
                         {/* {item.UserID && <Link href={`/admin/users/edit/${item.UserID}`} className="text-xs text-blue-600 hover:underline">View User</Link>} */}
                    </TableCell>
                     {/* Display Book Title if available */}
                     <TableCell>
                        {item.BookTitle ? (
                            <div className="flex items-center gap-1 text-xs">
                                <Book className="h-3 w-3 text-muted-foreground"/> {item.BookTitle}
                            </div>
                         ) : (
                            <span className="text-muted-foreground italic">General Feedback</span>
                        )}
                      </TableCell>
                    <TableCell>
                       <RatingStars rating={item.Rating} />
                    </TableCell>
                    {/* Use Comments */}
                    <TableCell className="whitespace-pre-wrap break-words">{item.Comments || <span className="text-muted-foreground italic">No comment</span>}</TableCell>
                    {/* Optional Actions Cell */}
                    {/* <TableCell className="text-right">
                        <Button variant="ghost" size="sm">...</Button>
                    </TableCell> */}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  {/* Update colspan */}
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    No feedback submitted yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        {/* Optional Footer for pagination */}
         {/* <CardFooter>
            <div className="text-xs text-muted-foreground">
                Showing <strong>{feedbackList.length}</strong> feedback items.
            </div>
         </CardFooter> */}
      </Card>
    </div>
  );
}
