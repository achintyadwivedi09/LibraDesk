'use client'; // Client component for form interaction

import { useState, useEffect, type FormEvent } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea"; // Added Textarea for Address
import { useToast } from "@/hooks/use-toast";
import { UserCog, Loader2, ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import type { User } from '@/types'; // Import User type
import { query } from '@/lib/db'; // Import query
import Link from 'next/link'; // Import Link
import { revalidatePath } from 'next/cache'; // Import revalidatePath
import { format, isValid } from 'date-fns'; // Added format, isValid

// Server Action to get current user data - Updated for 'user' schema
async function getUserById(userId: number): Promise<User | null> {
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
async function updateUserAction(userId: number, formData: FormData): Promise<{ success: boolean; message: string }> {
    'use server';
     if (isNaN(userId) || userId <= 0) return { success: false, message: "Invalid user ID." };

    // --- Match schema: Get fields from form ---
    const name = formData.get('name') as string;
    const email = formData.get('email') as string;
    const phone = formData.get('phone') as string | null;
    const address = formData.get('address') as string | null;
    const membershipType = formData.get('membershipType') as User['MembershipType'] | null; // Allow null based on schema
    // JoinDate is usually not editable

    if (!name) return { success: false, message: "Name is required." };
    if (!email) return { success: false, message: "Email is required." };
    if (!/\S+@\S+\.\S+/.test(email)) return { success: false, message: "Please enter a valid email address." };

     // Validate MembershipType if provided
     if (membershipType && !['regular', 'premium', 'guest'].includes(membershipType)) {
         return { success: false, message: "Invalid membership type specified." };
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

        // --- Match schema: Update `user` table with correct fields ---
        const sql = `UPDATE user SET Name = ?, Email = ?, Phone = ?, Address = ?, MembershipType = ? WHERE UserId = ?`;
        const params = [name, email, phone || null, address || null, membershipType || null, userId];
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

    const result = await updateUserAction(user.UserId, formData); // Use UserId

    setIsSubmitting(false);
    if (result.success) {
      toast({ title: "Success", description: result.message });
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
             <div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>
             <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-10 w-full" /></div>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>
                 <div className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-10 w-full" /></div>
             </div>
             <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-20 w-full" /></div> {/* Skeleton for Address */}
           </CardContent>
           <CardFooter>
             <Skeleton className="h-10 w-full" />
           </CardFooter>
         </Card>
       </div>
    );
  }

  if (!user) {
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
            <UserCog className="h-6 w-6 text-primary" /> Edit User: {user.Name} {/* Use Name */}
          </CardTitle>
          <CardDescription>Update the user's details. Joined on: {isValid(user.JoinDate) ? format(user.JoinDate, 'PPP') : 'N/A'}</CardDescription> {/* Show JoinDate */}
        </CardHeader>

        <form onSubmit={handleUpdate}>
            <CardContent className="space-y-4">
                {/* Changed fields to match schema */}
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
                        className="min-h-[60px]" // Slightly smaller textarea
                        disabled={isSubmitting}
                    />
                 </div>

                <div className="space-y-2">
                    <Label htmlFor="membershipType">Membership Type</Label>
                     {/* Use schema enum values, allow null/empty */}
                    <Select name="membershipType" defaultValue={user.MembershipType || ""} disabled={isSubmitting}>
                        <SelectTrigger id="membershipType">
                        <SelectValue placeholder="Select membership type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="">(None)</SelectItem>
                            <SelectItem value="regular">Regular</SelectItem>
                            <SelectItem value="premium">Premium</SelectItem>
                            <SelectItem value="guest">Guest</SelectItem>
                        </SelectContent>
                    </Select>
                 </div>

            {/* Removed Role field */}
            {/* Password change should be a separate, secure process */}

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
