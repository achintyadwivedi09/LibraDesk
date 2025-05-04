'use server'; // Server component to fetch users

import { query } from '@/lib/db';
import type { User } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, UserCog } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from '@/components/ui/button'; // Import Button
import Link from 'next/link'; // Import Link

// Function to fetch users from the database
async function getUsers(): Promise<User[]> {
  const sql = `
    SELECT UserID, Username, Email, FirstName, LastName, Role, CreatedAt, UpdatedAt
    FROM Users
    ORDER BY Username ASC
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

// Placeholder function for future actions (edit, delete)
async function deleteUserAction(userId: number) {
    'use server';
    console.log(`Attempting to delete user with ID: ${userId}`);
    // IMPORTANT: Add logic to prevent deleting the last admin, check dependencies, etc.
    // For now, just a placeholder delete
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
        if (true /* Check if this user is the last admin */) {
             const userRoleResult = await query<{ Role: 'user' | 'admin'}[]>("SELECT Role FROM Users WHERE UserID = ?", [userId]);
             if (userRoleResult.length > 0 && userRoleResult[0].Role === 'admin') {
                 const adminCountResult = await query<{ count: number }[]>("SELECT COUNT(*) as count FROM Users WHERE Role = 'admin'");
                 if (adminCountResult.length > 0 && adminCountResult[0].count <= 1) {
                     console.error(`Cannot delete user ${userId}: This is the last admin account.`);
                     return { success: false, message: "Cannot delete the last administrator account." };
                 }
             }
        }


        const result = await query<{ affectedRows: number }>('DELETE FROM Users WHERE UserID = ?', [userId]);
        if (result.affectedRows > 0) {
             console.log(`User ${userId} deleted successfully.`);
            // revalidatePath('/admin/users'); // Need to import revalidatePath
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
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="hidden md:table-cell">Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="hidden lg:table-cell">Registered On</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length > 0 ? (
                users.map((user) => (
                  <TableRow key={user.UserID}>
                    <TableCell className="font-medium">{user.Username}</TableCell>
                    <TableCell>{user.Email}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      {user.FirstName || user.LastName ? `${user.FirstName || ''} ${user.LastName || ''}`.trim() : 'N/A'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.Role === 'admin' ? 'destructive' : 'secondary'}>
                        {user.Role}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{user.CreatedAt.toLocaleDateString()}</TableCell>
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
                          {/* TODO: Implement Delete Confirmation Dialog */}
                           <DropdownMenuItem
                                className="text-destructive flex items-center gap-2 cursor-pointer"
                                onClick={async () => {
                                    const confirmDelete = confirm(`Are you sure you want to delete user "${user.Username}"? This action cannot be undone.`);
                                    if (confirmDelete) {
                                        const result = await deleteUserAction(user.UserID);
                                        // TODO: Show toast message
                                        if (!result.success) {
                                            alert(result.message); // Simple alert for MVP
                                        } else {
                                            window.location.reload(); // Simple refresh
                                        }
                                    }
                                }}
                            >
                               <Trash2 className="h-4 w-4"/> Delete User
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
               ) : (
                 <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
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

import { Trash2 } from 'lucide-react'; // Import Trash2 icon

