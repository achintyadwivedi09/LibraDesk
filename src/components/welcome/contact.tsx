"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Mail, Phone, MapPin } from "lucide-react";

// Placeholder function - replace with actual email sending logic
async function sendContactMessage(name: string, email: string, message: string): Promise<{ success: boolean; error?: string }> {
  console.log("Sending message:", { name, email, message });
  // Simulate API call
  await new Promise(resolve => setTimeout(resolve, 1000));
  // In a real app, you'd use fetch or axios to send this data to a backend endpoint
  // which would then use a service like SendGrid, Mailgun, or Nodemailer to send the email.
  // For now, we'll simulate success.
  if (name && email && message) {
    return { success: true };
  } else {
    return { success: false, error: "Please fill in all fields." };
  }
}


export function WelcomeContact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const result = await sendContactMessage(name, email, message);

    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Message Sent!",
        description: "Thank you for contacting us. We'll get back to you soon.",
      });
      setName("");
      setEmail("");
      setMessage("");
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to send message. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <section id="contact" className="w-full py-12 md:py-24 lg:py-32 bg-secondary">
      <div className="container px-4 md:px-6 grid gap-12 lg:grid-cols-2">
        <div className="space-y-6">
          <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">Get in Touch</h2>
          <p className="text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
            Have questions or feedback? We'd love to hear from you. Fill out the form or use the contact details provided.
          </p>
          <div className="space-y-4 text-muted-foreground">
            <div className="flex items-start gap-3">
              <Mail className="w-6 h-6 mt-1 text-primary flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-foreground">Email</h3>
                <a href="mailto:librarian@libradesk.com" className="hover:text-primary transition-colors">
                  librarian@libradesk.com
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-6 h-6 mt-1 text-primary flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-foreground">Phone</h3>
                <p>(123) 456-7890</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-6 h-6 mt-1 text-primary flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-foreground">Address</h3>
                <p>123 Library Lane, Knowledge City, BK 54321</p>
              </div>
            </div>
          </div>
        </div>
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Send us a Message</CardTitle>
            <CardDescription>We typically respond within 24 hours.</CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  placeholder="Your message here..."
                  className="min-h-[100px]"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Sending..." : "Send Message"}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </section>
  );
}