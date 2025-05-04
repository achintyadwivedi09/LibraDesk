'use client'; // Needs client-side interaction for form + potentially fetching user data

import { useState, useEffect, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea"; // For Address
import { useToast } from "@/hooks/use-toast";
import { UserCog, Loader2, Trash2, ShieldAlert, Mail, Phone, MapPin, CalendarDays } from 'lucide-react'; // Added icons
import { Skeleton } from '@/components/ui/skeleton';
import type { User } from '@/types'; // Import User type
import { query } from '@/lib/db'; // Import query
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"; // Import AlertDialog
import { format, isValid } from 'date-fns'; // Added format, isValid

// Server Action to get current user data - Updated for 'user' schema
async function getCurrentUser(userId: number): Promise<User | null> {
    'use server';
     if (isNaN(userId) || userId <= 0) return null;

    console.log(`Fetching profile for User ID: ${userId}`);
     try {
        // --- Match schema: Use `user` table and columns ---
        const sql = `SELECT UserId, Name, Email, Phone, Address, MembershipType, JoinDate FROM user WHERE UserId = ?`;
        // Update result type mapping
        const users = await query<(Omit<User, 'JoinDate'> & { JoinDate: string | Date })[]>(sql, [userId]);
        if (users.length > 0) {
             const user = users[0];
             return {
                ...user,
                 // Ensure JoinDate is a valid Date object
                 JoinDate: isValid(new Date(user.JoinDate)) ? new Date(user.JoinDate) : new Date(0), // Use epoch if invalid
            };
        }
        return null;
    } catch (error) {
        console.error("Error fetching user profile:", error);
        return null;
    }
}

// Server Action to update user profile - Updated for 'user' schema
async function updateUserProfile(userId: number, formData: FormData): Promise<{ success: boolean; message: string }> {
    'use server';
     if (isNaN(userId) || userId <= 0) return { success: false, message: "Invalid user ID." };

    // --- Match schema: Get fields from form ---
    const name = formData.get('name') as string; // Name is required
    const email = formData.get('email') as string; // Email is required
    const phone = formData.get('phone') as string | null;
    const address = formData.get('address') as string | null;
    // Password change should be handled separately

    if (!name) return { success: false, message: "Name is required." };
    if (!email) return { success: false, message: "Email is required." };
    if (!/\S+@\S+\.\S+/.test(email)) {
        return { success: false, message: "Please enter a valid email address." };
    }

    try {
         // Check if email is changing and if the new one is already taken
         const currentUser = await query<{ Email: string }[]>("SELECT Email FROM user WHERE UserId = ?", [userId]);
         if (currentUser.length === 0) return { success: false, message: "User not found." };

         if (currentUser[0].Email !== email) {
             const existingEmail = await query<{ UserId: number }[]>("SELECT UserId FROM user WHERE Email = ? AND UserId != ?", [email, userId]);
             if (existingEmail.length > 0) {
                 return { success: false, message: "This email address is already in use by another account." };
             }
         }

        // --- Match schema: Update `user` table, only editable fields ---
        // MembershipType and JoinDate are typically not user-editable here.
        const sql = `UPDATE user SET Name = ?, Email = ?, Phone = ?, Address = ? WHERE UserId = ?`;
        const params = [name, email, phone || null, address || null, userId];
        const result = await query<{ affectedRows: number }>(sql, params);

        if (result.affectedRows > 0) {
            revalidatePath('/user/profile'); // Revalidate profile page
            return { success: true, message: "Profile updated successfully." };
        } else {
            return { success: false, message: "Failed to update profile. User not found or no changes made." };
        }

    } catch (error) {
        console.error("Error updating profile:", error);
         let message = "Database error occurred during update.";
         if (error instanceof Error && error.message.includes('Duplicate entry') && error.message.includes('Email')) {
            message = "This email address is already in use by another account.";
         }
        return { success: false, message: message };
    }
}

// Server Action to delete user account - Updated for 'user' and 'loan' schema
async function deleteUserAccount(userId: number): Promise<{ success: boolean; message: string }> {
    'use server';
     if (isNaN(userId) || userId <= 0) return { success: false, message: "Invalid user ID." };

    console.log(`Attempting to delete account for User ID: ${userId}`);
    try {
         // 1. Check for active loans (ReturnDate is NULL)
         // --- Match schema: Use `loan` table ---
         const activeLoans = await query<{ LoanID: number }[]>("SELECT LoanID FROM loan WHERE UserID = ? AND ReturnDate IS NULL", [userId]);
         if (activeLoans.length > 0) {
             return { success: false, message: "Cannot delete account with active loans. Please return all borrowed books first." };
         }

         // 2. Optionally handle reservations (cancel 'Pending' ones)
         // --- Match schema: Use `reservation` table ---
          await query("DELETE FROM reservation WHERE UserID = ? AND Status = 'Pending'", [userId]);

         // 3. Optionally handle other dependencies (feedback, wishlist - maybe keep anonymized or delete)
          // Example: Delete wishlist items
          await query("DELETE FROM wishlist WHERE UserID = ?", [userId]);
          // Example: Nullify UserID in feedback (if schema allows NULL)
          // await query("UPDATE feedback SET UserID = NULL WHERE UserID = ?", [userId]);
          // Example: Delete feedback (more destructive)
          await query("DELETE FROM feedback WHERE UserID = ?", [userId]);


         // 4. Delete the user
         // --- Match schema: Use `user` table ---
        const result = await query<{ affectedRows: number }>("DELETE FROM user WHERE UserId = ?", [userId]);

        if (result.affectedRows > 0) {
            console.log(`User account ${userId} deleted successfully.`);
            // IMPORTANT: Invalidate session/token here via auth provider/logout action
             await logoutAction(); // Call the logout action
            return { success: true, message: "Account deleted successfully." };
        } else {
            return { success: false, message: "Failed to delete account. User not found." };
        }
    } catch (error) {
        console.error("Error deleting account:", error);
        // Check for foreign key constraint errors
        let message = "Database error occurred while deleting account.";
        if (error instanceof Error && error.message.includes('foreign key constraint fails')) {
             message = "Cannot delete user due to related records (e.g., penalties). Please contact support.";
         }
        return { success: false, message: message };
    }
}


// Import logoutAction
import { logoutAction } from '@/app/actions/auth-actions';


export default function UserProfilePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Placeholder for logged-in user ID - Replace with actual auth context/session retrieval
  const loggedInUserId = 1; // << --- !!! REPLACE WITH ACTUAL USER ID !!!

  useEffect(() => {
    if (!loggedInUserId) {
        toast({title: "Authentication Error", description: "Please log in to view your profile.", variant: "destructive"});
        router.push('/login'); // Redirect if not logged in
        return;
    }

    setIsLoading(true);
    getCurrentUser(loggedInUserId)
      .then(fetchedUser => {
        if (fetchedUser) {
          setUser(fetchedUser);
        } else {
          toast({ title: "Error", description: "Could not load user profile.", variant: "destructive" });
           router.push('/user/dashboard'); // Redirect to dashboard if profile fails
        }
      })
      .catch(err => {
           console.error("Profile fetch error:", err);
           toast({ title: "Error", description: "An error occurred while fetching your profile.", variant: "destructive" });
           router.push('/user/dashboard');
      })
      .finally(() => setIsLoading(false));
  }, [loggedInUserId, router, toast]);


  const handleProfileUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
     if (!user) return;
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);

    const result = await updateUserProfile(user.UserId, formData); // Use UserId

    setIsSubmitting(false);
    if (result.success) {
      toast({ title: "Success", description: result.message });
      // Refresh data
       getCurrentUser(loggedInUserId).then(setUser);
    } else {
      toast({ title: "Update Failed", description: result.message, variant: "destructive" });
    }
  };

   const handleDeleteAccount = async () => {
        if (!user) return;
        setIsDeleting(true);
        const result = await deleteUserAccount(user.UserId); // Use UserId
        // No need to set isDeleting false if redirecting

        if (result.success) {
             toast({ title: "Account Deleted", description: result.message });
             // Logout action handles redirect
        } else {
            setIsDeleting(false); // Only set if deletion failed
            toast({ title: "Deletion Failed", description: result.message, variant: "destructive" });
        }
    };


  return (
    <div className="flex justify-center items-start min-h-screen p-4 md:p-8">
      <Card className="w-full max-w-2xl shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="h-6 w-6 text-primary" /> My Profile
          </CardTitle>
          <CardDescription>View and update your account details.</CardDescription>
        </CardHeader>

        {isLoading ? (
          <CardContent className="space-y-6">
            {/* Skeletons adjusted for new fields */}
            <div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-10 w-full" /></div>
                 <div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>
            </div>
            <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-20 w-full" /></div>
            <div className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-10 w-full" /></div>
             <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-full" /></div>
             <Skeleton className="h-10 w-full mt-4" />
          </CardContent>
        ) : user ? (
          <>
            <form onSubmit={handleProfileUpdate}>
              <CardContent className="space-y-4">
                 {/* Display fields according to 'user' schema */}
                <div className="space-y-2">
                  <Label htmlFor="name">Name <span className="text-destructive">*</span></Label>
                  <Input id="name" name="name" defaultValue={user.Name} required disabled={isSubmitting}/>
                </div>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email <span className="text-destructive">*</span></Label>
                        <Input id="email" name="email" type="email" defaultValue={user.Email} required disabled={isSubmitting}/>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="phone">Phone</Label>
                        <Input id="phone" name="phone" defaultValue={user.Phone || ''} disabled={isSubmitting}/>
                    </div>
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                        id="address"
                        name="address"
                        defaultValue={user.Address || ''}
                        className="min-h-[60px]"
                        disabled={isSubmitting}
                    />
                 </div>
                  {/* Display Membership Type and Join Date (read-only) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <div className="space-y-2">
                        <Label>Membership Type</Label>
                        <Input value={user.MembershipType ? user.MembershipType.charAt(0).toUpperCase() + user.MembershipType.slice(1) : 'N/A'} disabled />
                     </div>
                     <div className="space-y-2">
                         <Label>Date Joined</Label>
                         <Input value={isValid(user.JoinDate) ? format(user.JoinDate, 'PPP') : 'N/A'} disabled />
                     </div>
                  </div>

                {/* Password change section removed - handle separately */}
              </CardContent>
              <CardFooter className="flex flex-col sm:flex-row justify-between items-center gap-4 border-t pt-6 mt-4">
                 <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : 'Save Changes'}
                 </Button>

                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                         <Button variant="destructive" disabled={isDeleting}>
                            <Trash2 className="mr-2 h-4 w-4" /> Delete My Account
                         </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-destructive"/>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete your account and remove your associated data (wishlist, feedback). Any active loans must be returned first.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteAccount}
                            disabled={isDeleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                             {isDeleting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Deleting...</> : 'Yes, Delete Account'}
                        </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>

              </CardFooter>
            </form>
          </>
        ) : (
            <CardContent>
                <p className="text-center text-destructive">Failed to load profile information.</p>
            </CardContent>
        )}
      </Card>
    </div>
  );
}
