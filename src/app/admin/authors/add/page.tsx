'use client'; // This component uses client-side state and form handling

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea"; // Import Textarea
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { addAuthorAction } from './actions'; // Import the server action

export default function AddAuthorPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const result = await addAuthorAction(formData);

    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Success",
        description: result.message,
      });
      router.push('/admin/authors'); // Redirect back to the author list
    } else {
      toast({
        title: "Error Adding Author",
        description: result.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex justify-center items-start min-h-screen p-4 md:p-8">
      <Card className="w-full max-w-2xl shadow-lg relative">
         <Link href="/admin/authors" className="absolute top-4 left-4 text-muted-foreground hover:text-primary z-10">
            <ArrowLeft className="h-5 w-5 inline-block mr-1" /> Back to Authors
          </Link>
        <CardHeader className="pt-12"> {/* Add padding to avoid overlap */}
          <CardTitle>Add New Author</CardTitle>
          <CardDescription>Enter the details for the new author.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="name">Author Name <span className="text-destructive">*</span></Label>
                <Input id="name" name="name" placeholder="e.g., Jane Austen" required disabled={isLoading} />
             </div>
             <div className="space-y-2">
                <Label htmlFor="biography">Biography (Optional)</Label>
                <Textarea
                    id="biography"
                    name="biography"
                    placeholder="Brief biography of the author..."
                    className="min-h-[100px]"
                    disabled={isLoading}
                 />
             </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Adding Author...</> : 'Add Author'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
