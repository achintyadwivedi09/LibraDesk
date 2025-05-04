'use server'; // Server component to fetch users

import { query } from '@/lib/db';
import type { User } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, UserCog, Trash2, Crown, User as UserIcon } from "lucide-react"; // Added Crown, UserIcon
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from '@/components/ui/button'; // Import Button
import Link from 'next/link'; // Import Link
import { format } from 'date-fns'; // For date formatting

// Function to fetch users from the database
async function getUsers(): Promise<User[]> {
  const sql = `
    SELECT UserID, Username, Email, FirstName, LastName, Role, MembershipType, CreatedAt, UpdatedAt
    FROM Users
    ORDER BY CreatedAt DESC -- Show newest users first
  `;
  try {
    const users = await query<User[]>(sql);
    // Ensure Date fields are correctly handled
    return users.map(user => ({
        ...user,
        CreatedAt: new Date(user.CreatedAt),
        UpdatedAt: new Date(user.UpdatedAt),
    }));
  } catch (error) {
    console.error("Failed to fetch users:", error);
    return []; // Return empty array on error
  }
}

// Server Action for deleting a user
async function deleteUserAction(userId: number): Promise<{ success: boolean; message: string }> {
    'use server';
    console.log(`Attempting to delete user with ID: ${userId}`);
    // IMPORTANT: Add logic to prevent deleting the last admin, check dependencies, etc.
    try {
         // Check if user has active loans
        const loans = await query<{ LoanID: number }[]>('SELECT LoanID FROM Loans WHERE UserID = ? AND Status = ?', [userId, 'borrowed']);
        if (loans.length > 0) {
            console.error(`Cannot delete user ${userId}: User has active loans.`);
            return { success: false, message: "Cannot delete user with active loans." };
        }

        // Check if user has active reservations
        const reservations = await query<{ ReservationID: number }[]>('SELECT ReservationID FROM Reservations WHERE UserID = ? AND Status = ?', [userId, 'active']);
        if (reservations.length > 0) {
            console.error(`Cannot delete user ${userId}: User has active reservations.`);
            return { success: false, message: "Cannot delete user with active reservations." };
        }

        // Prevent deleting the only admin user (example logic)
         const userRoleResult = await query<{ Role: 'user' | 'admin'}[]>("SELECT Role FROM Users WHERE UserID = ?", [userId]);
         if (userRoleResult.length > 0 && userRoleResult[0].Role === 'admin') {
             const adminCountResult = await query<{ count: number }[]>("SELECT COUNT(*) as count FROM Users WHERE Role = 'admin'");
             if (adminCountResult.length > 0 && adminCountResult[0].count <= 1) {
                 console.error(`Cannot delete user ${userId}: This is the last admin account.`);
                 return { success: false, message: "Cannot delete the last administrator account." };
             }
         }


        const result = await query<{ affectedRows: number }>('DELETE FROM Users WHERE UserID = ?', [userId]);
        if (result.affectedRows > 0) {
             console.log(`User ${userId} deleted successfully.`);
            // revalidatePath('/admin/users'); // Needs revalidation for UI update
            return { success: true, message: "User deleted successfully." };
        } else {
             console.error(`Failed to delete user ${userId}: User not found.`);
             return { success: false, message: "User not found." };
        }
    } catch (error) {
        console.error(`Error deleting user ${userId}:`, error);
        return { success: false, message: "Database error during deletion." };
    }
}

// Helper component for delete confirmation (using basic confirm for now)
function DeleteUserButton({ userId, username }: { userId: number; username: string }) {
    'use client';
    const [isDeleting, setIsDeleting] = React.useState(false);

    const handleDelete = async () => {
        const confirmDelete = confirm(`Are you sure you want to delete user "${username}"? This action cannot be undone and requires returning all books first.`);
        if (confirmDelete) {
            setIsDeleting(true);
            const result = await deleteUserAction(userId);
            setIsDeleting(false);
            if (!result.success) {
                alert(result.message); // Simple alert for now, use toast in full app
            } else {
                window.location.reload(); // Simple refresh for MVP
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
           {/* Add "Add User" button if needed */}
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
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="hidden md:table-cell">Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Membership</TableHead> {/* Added Membership Column */}
                <TableHead className="hidden lg:table-cell">Date Joined</TableHead> {/* Renamed */}
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length > 0 ? (
                users.map((user) => (
                  <TableRow key={user.UserID}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{user.UserID}</TableCell>
                    <TableCell className="font-medium">{user.Username}</TableCell>
                    <TableCell>{user.Email}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      {user.FirstName || user.LastName ? `${user.FirstName || ''} ${user.LastName || ''}`.trim() : <span className="text-muted-foreground italic">N/A</span>}
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.Role === 'admin' ? 'destructive' : 'secondary'}>
                         {user.Role === 'admin' ? <UserCog className="h-3 w-3 mr-1 inline-block" /> : <UserIcon className="h-3 w-3 mr-1 inline-block" />}
                        {user.Role}
                      </Badge>
                    </TableCell>
                    <TableCell> {/* Membership Cell */}
                       <Badge variant={user.MembershipType === 'premium' ? 'default' : 'outline'}>
                         {user.MembershipType === 'premium' && <Crown className="h-3 w-3 mr-1 inline-block" />}
                         {user.MembershipType.charAt(0).toUpperCase() + user.MembershipType.slice(1)}
                       </Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{format(user.CreatedAt, 'PP')}</TableCell> {/* Formatted Date */}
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
                          {/* TODO: Implement Edit User page link */}
                          <DropdownMenuItem asChild>
                             <Link href={`/admin/users/edit/${user.UserID}`} className="flex items-center gap-2 cursor-pointer">
                                <UserCog className="h-4 w-4"/> Edit User
                             </Link>
                          </DropdownMenuItem>
                          <DeleteUserButton userId={user.UserID} username={user.Username} />
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
               ) : (
                 <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground py-8"> {/* Updated colspan */}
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

// Need React for client component
import * as React from 'react';
