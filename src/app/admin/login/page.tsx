import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { BookOpenCheck } from "lucide-react";
import { redirect } from 'next/navigation'; // Import redirect

// Placeholder - Authentication logic needs to be implemented
const handleAdminLogin = async (formData: FormData) => {
  "use server";
  const username = formData.get("username");
  const password = formData.get("password");

  console.log("Admin Login attempt with:", { username, password });

  // Basic MVP authentication
  if (username === "admin" && password === "admin") {
    console.log("Admin login successful");
    redirect('/admin/dashboard'); // Redirect on success
  } else {
    console.error("Admin login failed: Invalid credentials");
    // TODO: Add user feedback for failed login (e.g., using react-toast)
    // For MVP, we just log the error. A redirect back to login with an error query param could also work.
    // redirect('/admin/login?error=InvalidCredentials');
  }
};

export default function AdminLoginPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-secondary">
      <Card className="w-full max-w-md shadow-lg">
         <CardHeader className="space-y-1 text-center">
           <Link href="/" className="inline-block mx-auto mb-4" aria-label="Home">
            <BookOpenCheck className="h-8 w-8 text-primary" />
           </Link>
          <CardTitle className="text-2xl font-bold">Admin Login</CardTitle>
          <CardDescription>Enter your credentials to access the admin dashboard.</CardDescription>
        </CardHeader>
        <form action={handleAdminLogin}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input id="username" name="username" type="text" placeholder="admin_user" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" required />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full">Login</Button>
             <p className="text-xs text-center text-muted-foreground">
              Not an admin? <Link href="/user/login" className="underline hover:text-primary">Login as User</Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
