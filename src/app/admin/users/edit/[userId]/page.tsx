'use client'; // Client component for form interaction

import { useState, useEffect, type FormEvent } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // Added Select
import { useToast } from "@/hooks/use-toast";
import { UserCog, Loader2, ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import type { User } from '@/types'; // Import User type
import { query } from '@/lib/db'; // Import query
import Link from 'next/link'; // Import Link
import { revalidatePath } from 'next/cache'; // Import revalidatePath


// Server Action to get current user data
async function getUserById(userId: number): Promise<User | null> {
    'use server';
     if (isNaN(userId) || userId <= 0) return null;

    // In a real app, get userId from session/token
    console.log(`Fetching profile for User ID: ${userId}`);
     try {
        const sql = `SELECT UserID, Username, Email, FirstName, LastName, Role, MembershipType, CreatedAt, UpdatedAt FROM Users WHERE UserID = ?`;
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
async function updateUserAction(userId: number, formData: FormData): Promise<{ success: boolean; message: string }> {
    'use server';
     if (isNaN(userId) || userId <= 0) return { success: false, message: "Invalid user ID." };

    const firstName = formData.get('firstName') as string | null;
    const lastName = formData.get('lastName') as string | null;
    const email = formData.get('email') as string;
    const role = formData.get('role') as User['Role'];
    const membershipType = formData.get('membershipType') as User['MembershipType'];
    // Password change should be handled separately

    if (!email) return { success: false, message: "Email is required." };
    if (!role || !['user', 'admin'].includes(role)) return { success: false, message: "Invalid role specified." };
    if (!membershipType || !['regular', 'premium'].includes(membershipType)) return { success: false, message: "Invalid membership type specified." };

     // Basic email validation
    if (!/\S+@\S+\.\S+/.test(email)) return { success: false, message: "Please enter a valid email address." };

    try {
         // Prevent making the last admin a non-admin
         const currentUser = await query<{ Role: string, Email: string }[]>("SELECT Role, Email FROM Users WHERE UserID = ?", [userId]);
         if (currentUser.length === 0) return { success: false, message: "User not found." };

         if (currentUser[0].Role === 'admin' && role !== 'admin') {
             const adminCount = await query<{ count: number }[]>("SELECT COUNT(*) as count FROM Users WHERE Role = 'admin'");
             if (adminCount.length > 0 && adminCount[0].count <= 1) {
                 return { success: false, message: "Cannot change the role of the last administrator." };
             }
         }

         // Check if email is changing and if the new one is already taken
         if (currentUser[0].Email !== email) {
             const existingEmail = await query<{ UserID: number }[]>("SELECT UserID FROM Users WHERE Email = ? AND UserID != ?", [email, userId]);
             if (existingEmail.length > 0) {
                 return { success: false, message: "This email address is already in use by another account." };
             }
         }

        const sql = `UPDATE Users SET FirstName = ?, LastName = ?, Email = ?, Role = ?, MembershipType = ? WHERE UserID = ?`;
        const params = [firstName || null, lastName || null, email, role, membershipType, userId];
        const result = await query<{ affectedRows: number }>(sql, params);

        if (result.affectedRows > 0) {
            revalidatePath('/admin/users'); // Revalidate the user list
            revalidatePath(`/admin/users/edit/${userId}`); // Revalidate this edit page
            return { success: true, message: "User updated successfully." };
        } else {
            return { success: false, message: "Failed to update user. User not found or no changes made." };
        }

    } catch (error) {
        console.error("Error updating user:", error);
         let message = "Database error occurred during update.";
         if (error instanceof Error && error.message.includes('Duplicate entry') && error.message.includes('Email')) {
            message = "This email address is already in use by another account.";
         }
        return { success: false, message: message };
    }
}


export default function EditUserPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userId = Number(params.userId); // Get userId from route params

  useEffect(() => {
    if (isNaN(userId) || userId <= 0) {
       toast({ title: "Error", description: "Invalid User ID.", variant: "destructive" });
       router.push('/admin/users');
       return;
    }

    setIsLoading(true);
    getUserById(userId)
      .then(fetchedUser => {
        if (fetchedUser) {
          setUser(fetchedUser);
        } else {
          toast({ title: "Error", description: "User not found.", variant: "destructive" });
          router.push('/admin/users');
        }
      })
      .catch(err => {
           console.error("Profile fetch error:", err);
           toast({ title: "Error", description: "An error occurred while fetching user data.", variant: "destructive" });
           router.push('/admin/users');
      })
      .finally(() => setIsLoading(false));
  }, [userId, router, toast]);


  const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
     if (!user) return;
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);

    const result = await updateUserAction(user.UserID, formData);

    setIsSubmitting(false);
    if (result.success) {
      toast({ title: "Success", description: result.message });
      // Optionally redirect back to user list
      router.push('/admin/users');
    } else {
      toast({ title: "Update Failed", description: result.message, variant: "destructive" });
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
           <CardContent className="space-y-6">
             <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-10 w-full" /></div>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-full" /></div>
                 <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-full" /></div>
             </div>
              <div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>
                 <div className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-10 w-full" /></div>
             </div>
           </CardContent>
           <CardFooter>
             <Skeleton className="h-10 w-full" />
           </CardFooter>
         </Card>
       </div>
    );
  }

  if (!user) {
     // This state should ideally be handled by the redirect in useEffect
     return <div className="p-8 text-center text-destructive">User not found. Redirecting...</div>;
  }

  return (
    <div className="flex justify-center items-start min-h-screen p-4 md:p-8">
      <Card className="w-full max-w-2xl shadow-lg relative">
           <Link href="/admin/users" className="absolute top-4 left-4 text-muted-foreground hover:text-primary z-10">
            <ArrowLeft className="h-5 w-5 inline-block mr-1" /> Back to Users
          </Link>
        <CardHeader className="pt-12"> {/* Padding top */}
          <CardTitle className="flex items-center gap-2">
            <UserCog className="h-6 w-6 text-primary" /> Edit User: {user.Username}
          </CardTitle>
          <CardDescription>Update the user's details.</CardDescription>
        </CardHeader>

        <form onSubmit={handleUpdate}>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label htmlFor="role">Role <span className="text-destructive">*</span></Label>
                    <Select name="role" defaultValue={user.Role} required disabled={isSubmitting}>
                        <SelectTrigger id="role">
                        <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="user">User</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                    </Select>
                 </div>
                  <div className="space-y-2">
                    <Label htmlFor="membershipType">Membership Type <span className="text-destructive">*</span></Label>
                    <Select name="membershipType" defaultValue={user.MembershipType} required disabled={isSubmitting}>
                        <SelectTrigger id="membershipType">
                        <SelectValue placeholder="Select membership type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="regular">Regular</SelectItem>
                            <SelectItem value="premium">Premium</SelectItem>
                        </SelectContent>
                    </Select>
                 </div>
            </div>

            {/* Add password change section separately if needed */}

            </CardContent>
            <CardFooter>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : 'Save Changes'}
            </Button>
            </CardFooter>
        </form>

      </Card>
    </div>
  );
}
