'use server'; // Server component to fetch users

import { query } from '@/lib/db';
import type { User } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, UserCog, Trash2, Crown, User as UserIcon, Mail, Phone, MapPin } from "lucide-react"; // Added icons
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from '@/components/ui/button'; // Import Button
import Link from 'next/link'; // Import Link
import { format, isValid } from 'date-fns'; // For date formatting, added isValid
import { revalidatePath } from 'next/cache'; // For revalidation
import * as React from 'react'; // Import React for client component

// Function to fetch users from the database - Updated for 'user' schema
async function getUsers(): Promise<User[]> {
  // --- Match schema: Use `user` table and columns ---
  const sql = `
    SELECT UserId, Name, Email, Phone, Address, MembershipType, JoinDate
    FROM user
    ORDER BY JoinDate DESC -- Show newest users first
  `;
  try {
    // Result type needs to match SELECT statement
    const usersData = await query<(Omit<User, 'JoinDate'> & { JoinDate: string | Date })[]>(sql);
    // Ensure Date fields are correctly handled
    return usersData.map(user => ({
        ...user,
        // Ensure JoinDate is a valid Date object
        JoinDate: isValid(new Date(user.JoinDate)) ? new Date(user.JoinDate) : new Date(0), // Use epoch if invalid
    }));
  } catch (error) {
    console.error("Failed to fetch users:", error);
    return []; // Return empty array on error
  }
}

// Server Action for deleting a user - Updated for schema
async function deleteUserAction(userId: number): Promise<{ success: boolean; message: string }> {
    'use server';
    console.log(`Attempting to delete user with ID: ${userId}`);

    try {
         // Check if user has active loans (loans not returned)
         // --- Match schema: Use `loan` table, check `ReturnDate` ---
        const loans = await query<{ LoanID: number }[]>('SELECT LoanID FROM loan WHERE UserID = ? AND ReturnDate IS NULL', [userId]);
        if (loans.length > 0) {
            console.error(`Cannot delete user ${userId}: User has active loans.`);
            return { success: false, message: "Cannot delete user with active loans." };
        }

        // Check if user has active reservations ('Pending' status)
        // --- Match schema: Use `reservation` table, check `Status` ---
        const reservations = await query<{ ReservationID: number }[]>('SELECT ReservationID FROM reservation WHERE UserID = ? AND Status = ?', [userId, 'Pending']);
        if (reservations.length > 0) {
            console.error(`Cannot delete user ${userId}: User has active reservations.`);
             // Optionally, auto-cancel reservations here before deleting user
             // await query("DELETE FROM reservation WHERE UserID = ? AND Status = ?", [userId, 'Pending']);
            return { success: false, message: "Cannot delete user with active reservations. Please cancel them first." };
        }

        // Check if trying to delete the only user (optional safety measure)
         const userCountResult = await query<{ count: number }[]>("SELECT COUNT(*) as count FROM user");
         if (userCountResult.length > 0 && userCountResult[0].count <= 1) {
             console.error(`Cannot delete user ${userId}: This is the last user account.`);
             return { success: false, message: "Cannot delete the last user account." };
         }

        // Proceed with deletion
        const result = await query<{ affectedRows: number }>('DELETE FROM user WHERE UserId = ?', [userId]); // Use UserId
        if (result.affectedRows > 0) {
             console.log(`User ${userId} deleted successfully.`);
             revalidatePath('/admin/users'); // Revalidate for UI update
            return { success: true, message: "User deleted successfully." };
        } else {
             console.error(`Failed to delete user ${userId}: User not found.`);
             return { success: false, message: "User not found." };
        }
    } catch (error) {
        console.error(`Error deleting user ${userId}:`, error);
        // Provide more specific error message if possible
        let message = "Database error during deletion.";
        if (error instanceof Error && error.message.includes('foreign key constraint fails')) {
            message = "Cannot delete user due to related records (e.g., penalties, feedback). Please resolve dependencies first.";
        }
        return { success: false, message: message };
    }
}

// Helper component for delete confirmation (using basic confirm for now)
function DeleteUserButton({ userId, userName }: { userId: number; userName: string }) {
    'use client';
    const [isDeleting, setIsDeleting] = React.useState(false);
    const router = useRouter(); // Get router for refresh

    const handleDelete = async () => {
        const confirmDelete = confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone and requires returning all books first.`);
        if (confirmDelete) {
            setIsDeleting(true);
            const result = await deleteUserAction(userId);
            setIsDeleting(false);
            if (!result.success) {
                alert(result.message); // Simple alert for now, use toast in full app
            } else {
                // Use router.refresh() for App Router instead of full reload
                router.refresh();
            }
        }
    };

    return (
        <DropdownMenuItem
            className="text-destructive flex items-center gap-2 cursor-pointer"
            onClick={handleDelete}
            disabled={isDeleting}
            onSelect={(e) => e.preventDefault()} // prevent default closing
        >
            {isDeleting ? (
                <> <Trash2 className="h-4 w-4 animate-spin" /> Deleting...</>
            ) : (
                <> <Trash2 className="h-4 w-4" /> Delete User </>
            )}
        </DropdownMenuItem>
    );
}

export default async function AdminUsersPage() {
  const users = await getUsers();

  return (
    <div className="flex flex-col gap-4 p-4 md:p-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">User Management</h1>
           {/* TODO: Add "Add User" button */}
           {/* <Button asChild size="sm"><Link href="/admin/users/add">Add User</Link></Button> */}
        </div>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>View and manage all registered users.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                 <TableHead className="w-[80px]">User ID</TableHead>
                <TableHead>Name</TableHead> {/* Changed from Username */}
                <TableHead>Contact</TableHead> {/* Combined Email/Phone */}
                <TableHead className="hidden md:table-cell">Address</TableHead>
                <TableHead>Membership</TableHead>
                <TableHead className="hidden lg:table-cell">Date Joined</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length > 0 ? (
                users.map((user) => (
                  <TableRow key={user.UserId}> {/* Use UserId */}
                    <TableCell className="font-mono text-xs text-muted-foreground">{user.UserId}</TableCell>
                    <TableCell className="font-medium">{user.Name}</TableCell> {/* Use Name */}
                    <TableCell>
                        <div className="flex items-center gap-1 text-xs">
                            <Mail className="h-3 w-3"/> {user.Email || 'N/A'}
                        </div>
                         {user.Phone && (
                           <div className="flex items-center gap-1 text-xs mt-1 text-muted-foreground">
                                <Phone className="h-3 w-3"/> {user.Phone}
                           </div>
                         )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-xs">
                      {user.Address || <span className="text-muted-foreground italic">N/A</span>}
                    </TableCell>
                    <TableCell> {/* Membership Cell */}
                       <Badge variant={user.MembershipType === 'premium' ? 'default' : user.MembershipType === 'guest' ? 'secondary' : 'outline'}>
                         {user.MembershipType === 'premium' && <Crown className="h-3 w-3 mr-1 inline-block" />}
                         {user.MembershipType ? user.MembershipType.charAt(0).toUpperCase() + user.MembershipType.slice(1) : 'Unknown'}
                       </Badge>
                    </TableCell>
                    {/* Use JoinDate */}
                    <TableCell className="hidden lg:table-cell">{isValid(user.JoinDate) ? format(user.JoinDate, 'PP') : 'Invalid Date'}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          {/* Update href to use UserId */}
                          <DropdownMenuItem asChild>
                             <Link href={`/admin/users/edit/${user.UserId}`} className="flex items-center gap-2 cursor-pointer">
                                <UserCog className="h-4 w-4"/> Edit User
                             </Link>
                          </DropdownMenuItem>
                          {/* Pass UserId and Name */}
                          <DeleteUserButton userId={user.UserId} userName={user.Name} />
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
               ) : (
                 <TableRow>
                    {/* Updated colspan */}
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      No users found.
                    </TableCell>
                 </TableRow>
               )}
            </TableBody>
          </Table>
        </CardContent>
         {/* Optional Footer */}
         {/* <CardFooter>
            <div className="text-xs text-muted-foreground">
                Showing <strong>{users.length}</strong> users.
            </div>
         </CardFooter> */}
      </Card>
    </div>
  );
}

// Need useRouter for client component refresh
import { useRouter } from 'next/navigation';
