'use client'; // Needs client-side interaction for form + potentially fetching user data

import { useState, useEffect, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { UserCog, Loader2, Trash2, ShieldAlert } from 'lucide-react';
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

// Server Action to get current user data (replace with actual auth logic)
async function getCurrentUser(userId: number): Promise<User | null> {
    'use server';
     if (isNaN(userId) || userId <= 0) return null;

    // In a real app, get userId from session/token
    console.log(`Fetching profile for User ID: ${userId}`);
     try {
        const sql = `SELECT UserID, Username, Email, FirstName, LastName, Role, CreatedAt, UpdatedAt FROM Users WHERE UserID = ?`;
        const users = await query<User[]>(sql, [userId]);
        if (users.length > 0) {
             const user = users[0];
             return {
                ...user,
                CreatedAt: new Date(user.CreatedAt),
                UpdatedAt: new Date(user.UpdatedAt),
            };
        }
        return null;
    } catch (error) {
        console.error("Error fetching user profile:", error);
        return null;
    }
}

// Server Action to update user profile
async function updateUserProfile(userId: number, formData: FormData): Promise<{ success: boolean; message: string }> {
    'use server';
     if (isNaN(userId) || userId <= 0) return { success: false, message: "Invalid user ID." };

    const firstName = formData.get('firstName') as string | null;
    const lastName = formData.get('lastName') as string | null;
    const email = formData.get('email') as string;
    // Password change should be handled separately for security
    // const currentPassword = formData.get('currentPassword') as string;
    // const newPassword = formData.get('newPassword') as string;

    if (!email) {
        return { success: false, message: "Email is required." };
    }
     // Basic email validation (more robust validation recommended)
    if (!/\S+@\S+\.\S+/.test(email)) {
        return { success: false, message: "Please enter a valid email address." };
    }

    try {
         // Check if email is changing and if the new one is already taken
         const currentUser = await query<{ Email: string }[]>("SELECT Email FROM Users WHERE UserID = ?", [userId]);
         if (currentUser.length === 0) return { success: false, message: "User not found." };

         if (currentUser[0].Email !== email) {
             const existingEmail = await query<{ UserID: number }[]>("SELECT UserID FROM Users WHERE Email = ? AND UserID != ?", [email, userId]);
             if (existingEmail.length > 0) {
                 return { success: false, message: "This email address is already in use by another account." };
             }
         }

        // TODO: Implement password change logic securely if needed
        // - Verify currentPassword against stored hash
        // - Hash newPassword before storing

        const sql = `UPDATE Users SET FirstName = ?, LastName = ?, Email = ? WHERE UserID = ?`;
        const params = [firstName || null, lastName || null, email, userId];
        const result = await query<{ affectedRows: number }>(sql, params);

        if (result.affectedRows > 0) {
            // revalidatePath('/user/profile'); // Revalidate if needed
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

// Server Action to delete user account
async function deleteUserAccount(userId: number): Promise<{ success: boolean; message: string }> {
    'use server';
     if (isNaN(userId) || userId <= 0) return { success: false, message: "Invalid user ID." };

    console.log(`Attempting to delete account for User ID: ${userId}`);
    try {
         // 1. Check for active loans
         const activeLoans = await query<{ LoanID: number }[]>("SELECT LoanID FROM Loans WHERE UserID = ? AND Status = 'borrowed'", [userId]);
         if (activeLoans.length > 0) {
             return { success: false, message: "Cannot delete account with active loans. Please return all borrowed books first." };
         }

         // 2. Optionally handle reservations (cancel them?)
          await query("UPDATE Reservations SET Status = 'cancelled' WHERE UserID = ? AND Status = 'active'", [userId]);


         // 3. Optionally handle other dependencies (feedback, wishlist - maybe keep anonymized?)

         // 4. Delete the user
        const result = await query<{ affectedRows: number }>("DELETE FROM Users WHERE UserID = ?", [userId]);

        if (result.affectedRows > 0) {
            // IMPORTANT: Log the user out after deletion! This needs integration with your auth system.
            console.log(`User account ${userId} deleted successfully.`);
            // Invalidate session/token here
            return { success: true, message: "Account deleted successfully." };
        } else {
            return { success: false, message: "Failed to delete account. User not found." };
        }
    } catch (error) {
        console.error("Error deleting account:", error);
        return { success: false, message: "Database error occurred while deleting account." };
    }
}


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
        router.push('/user/dashboard'); // Redirect if not logged in (login page removed)
        return;
    }

    setIsLoading(true);
    getCurrentUser(loggedInUserId)
      .then(fetchedUser => {
        if (fetchedUser) {
          setUser(fetchedUser);
        } else {
          toast({ title: "Error", description: "Could not load user profile.", variant: "destructive" });
          // Maybe redirect to login or dashboard
           router.push('/user/dashboard');
        }
      })
      .catch(err => {
           console.error("Profile fetch error:", err);
           toast({ title: "Error", description: "An error occurred while fetching your profile.", variant: "destructive" });
      })
      .finally(() => setIsLoading(false));
  }, [loggedInUserId, router, toast]);


  const handleProfileUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
     if (!user) return;
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);

    const result = await updateUserProfile(user.UserID, formData);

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
        const result = await deleteUserAccount(user.UserID);
        setIsDeleting(false);

        if (result.success) {
             toast({ title: "Account Deleted", description: result.message });
             // IMPORTANT: Need to trigger logout mechanism here
             console.log("Need to log user out now...");
             router.push('/'); // Redirect to home page after deletion
        } else {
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
            <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-10 w-full" /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-full" /></div>
                <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-full" /></div>
            </div>
             <div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>
             <Skeleton className="h-10 w-full" />
          </CardContent>
        ) : user ? (
          <>
            <form onSubmit={handleProfileUpdate}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input id="username" value={user.Username} disabled />
                   <p className="text-xs text-muted-foreground">Username cannot be changed.</p>
                </div>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <Input id="firstName" name="firstName" defaultValue={user.FirstName || ''} disabled={isSubmitting}/>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input id="lastName" name="lastName" defaultValue={user.LastName || ''} disabled={isSubmitting}/>
                    </div>
                 </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email <span className="text-destructive">*</span></Label>
                  <Input id="email" name="email" type="email" defaultValue={user.Email} required disabled={isSubmitting}/>
                </div>
                {/* Add password change section if needed - Requires careful implementation */}
                {/* <Separator className="my-4" />
                <h3 className="text-lg font-medium">Change Password</h3>
                 <div className="space-y-2">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <Input id="currentPassword" name="currentPassword" type="password" disabled={isSubmitting} />
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password</Label>
                    <Input id="newPassword" name="newPassword" type="password" disabled={isSubmitting} />
                 </div> */}
              </CardContent>
              <CardFooter className="flex flex-col sm:flex-row justify-between items-center gap-4">
                 <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : 'Save Changes'}
                 </Button>

                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                         <Button variant="destructive" disabled={isDeleting}>
                            <Trash2 className="mr-2 h-4 w-4" /> Delete Account
                         </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-destructive"/>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete your account and remove your data from our servers. Any active loans must be returned first.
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
