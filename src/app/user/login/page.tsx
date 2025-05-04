import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { BookOpenCheck } from "lucide-react";
import { redirect } from 'next/navigation'; // Import redirect

// Placeholder - Authentication logic needs to be implemented
const handleUserLogin = async (formData: FormData) => {
  "use server";
  const userId = formData.get("userId"); // Can be ID or email
  const password = formData.get("password");

  console.log("User Login attempt with:", { userId, password });

  // Basic MVP authentication
  if (userId === "user" && password === "user") {
    console.log("User login successful");
    redirect('/user/dashboard'); // Redirect on success
  } else {
     console.error("User login failed: Invalid credentials");
    // TODO: Add user feedback for failed login
    // redirect('/user/login?error=InvalidCredentials');
  }
};

export default function UserLoginPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-secondary">
      <Card className="w-full max-w-md shadow-lg">
         <CardHeader className="space-y-1 text-center">
           <Link href="/" className="inline-block mx-auto mb-4" aria-label="Home">
            <BookOpenCheck className="h-8 w-8 text-primary" />
           </Link>
          <CardTitle className="text-2xl font-bold">User Login</CardTitle>
          <CardDescription>Enter your credentials to access your library account.</CardDescription>
        </CardHeader>
         <form action={handleUserLogin}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="userId">User ID / Email</Label>
              <Input id="userId" name="userId" type="text" placeholder="your_id or email@example.com" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" required />
            </div>
             {/* Optional: Add 'Forgot Password?' link */}
             <div className="text-right">
                 <Link href="#" className="text-xs text-muted-foreground hover:underline hover:text-primary">Forgot password?</Link>
             </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full">Login</Button>
             <p className="text-xs text-center text-muted-foreground">
              Are you an admin? <Link href="/admin/login" className="underline hover:text-primary">Login Here</Link>
            </p>
             {/* Optional: Add 'Register' link if self-registration is allowed */}
             {/* <p className="text-xs text-center text-muted-foreground">
                Don't have an account? <Link href="/register" className="underline hover:text-primary">Register</Link>
             </p> */}
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
