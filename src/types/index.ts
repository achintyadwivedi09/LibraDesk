// src/types/index.ts

export interface Book {
  BookID: number;
  Title: string;
  Genre?: string | null;
  ISBN?: string | null;
  YearOfPublication?: number | null;
  TotalCopies: number;
  AvailableCopies: number; // Tracks currently available copies
  BranchID?: number | null;
  AuthorID?: number | null;
  CategoryID?: number | null;
  CreatedAt: Date;
  UpdatedAt: Date;
  // Optional: Add fields if joining with Authors, Categories etc.
  AuthorName?: string;
  CategoryName?: string;
}

export interface User {
  UserID: number;
  Username: string;
  // PasswordHash should not be exposed to the client
  Email: string;
  FirstName?: string | null;
  LastName?: string | null;
  Role: 'user' | 'admin';
  MembershipType: 'regular' | 'premium'; // Added MembershipType
  CreatedAt: Date;
  UpdatedAt: Date;
}

export interface Loan {
  LoanID: number;
  BookID: number;
  UserID: number;
  LoanDate: Date;
  DueDate: Date;
  ReturnDate?: Date | null;
  Status: 'borrowed' | 'returned' | 'overdue';
  // Optional joined data
  BookTitle?: string;
  Username?: string;
}

export interface Reservation {
    ReservationID: number;
    BookID: number;
    UserID: number;
    ReservationDate: Date;
    Status: 'active' | 'fulfilled' | 'cancelled' | 'expired'; // Added 'expired'
    FulfilledDate?: Date | null; // Added
    ExpiryDate?: Date | null; // Added
    // Optional joined data
    BookTitle?: string;
    Username?: string;
    CreatedAt: Date; // Added
    UpdatedAt: Date; // Added
}

export interface WishlistItem {
    WishlistItemID: number;
    UserID: number;
    BookID: number;
    AddedDate: Date;
    // Optional joined data
    BookTitle?: string;
    AvailableCopies?: number; // Added for wishlist display
    Genre?: string; // Added
    YearOfPublication?: number; // Added
    CreatedAt: Date; // Added
    UpdatedAt: Date; // Added
}

export interface Feedback {
    FeedbackID: number;
    UserID: number;
    BookID?: number | null; // Optional, feedback might be general
    Rating?: number | null; // e.g., 1-5 stars
    Comment: string;
    FeedbackDate: Date;
     // Optional joined data
    Username?: string;
    BookTitle?: string;
    CreatedAt: Date; // Added
    UpdatedAt: Date; // Added
}

// You might add more types for Authors, Categories, Branches etc. if needed

export interface Author {
    AuthorID: number;
    Name: string;
    Biography?: string | null;
    CreatedAt: Date; // Added
    UpdatedAt: Date; // Added
}

export interface Category {
    CategoryID: number;
    Name: string;
    Description?: string | null;
    CreatedAt: Date; // Added
    UpdatedAt: Date; // Added
}

export interface Branch {
    BranchID: number;
    Name: string;
    Location?: string | null;
    CreatedAt: Date; // Added
    UpdatedAt: Date; // Added
}
