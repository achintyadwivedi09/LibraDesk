// src/types/index.ts

// Matches the `book` table schema
export interface Book {
  BookID: string; // Changed to string (varchar(10))
  Title: string;
  Genre?: string | null;
  ISBN: string; // Changed to NOT NULL
  YearOfPublication?: number | null;
  TotalCopies: number;
  AvailableCopies: number; // This needs to be calculated or managed separately as it's not in the `book` schema directly. Assuming it's maintained for application logic.
  BranchID?: number | null;
  AuthorID?: number | null;
  CategoryID?: string | null; // Changed to string (varchar(10))
  // Removed CreatedAt, UpdatedAt
  // Optional joined data
  AuthorName?: string;
  CategoryName?: string;
}

// Matches the `user` table schema
export interface User {
  UserId: number; // Changed from UserID
  Name: string; // Replaced Username, FirstName, LastName
  Email: string;
  Phone?: string | null;
  Address?: string | null;
  MembershipType?: 'regular' | 'premium' | 'guest' | null; // Added 'guest', made nullable based on schema
  JoinDate: Date; // Changed from CreatedAt
  // Removed PasswordHash, Role, UpdatedAt
}

// Matches the `loan` table schema
export interface Loan {
  LoanID: number;
  UserID: number; // Changed from UserId to match loan schema FK
  BookID: string; // Changed to string (varchar(10))
  IssueDate: Date; // Changed from LoanDate
  DueDate: Date;
  ReturnDate?: Date | null;
  FineAmount?: number | null; // Changed type to number (decimal(5,2))
  // Status needs to be inferred application-side based on ReturnDate and DueDate
  // Removed Status
  // Optional joined data
  BookTitle?: string;
  Username?: string; // Corresponds to User.Name
}

// Matches the `reservation` table schema
export interface Reservation {
  ReservationID: number;
  UserID: number; // Changed from UserId
  BookID: string; // Changed to string (varchar(10))
  ReservationDate: Date;
  Status: 'Pending' | 'Completed'; // Changed enum values
  // Removed FulfilledDate, ExpiryDate, CreatedAt, UpdatedAt
  // Optional joined data
  BookTitle?: string;
  Username?: string; // Corresponds to User.Name
}

// Matches the `wishlist` table schema
export interface WishlistItem {
  WishlistID: number; // Changed from WishlistItemID
  UserID: number; // Changed from UserId
  BookID: string; // Changed to string (varchar(10))
  AddedDate: Date;
  // Removed CreatedAt, UpdatedAt
  // Optional joined data
  BookTitle?: string;
  AvailableCopies?: number; // Kept for display logic, though not in wishlist schema
  Genre?: string; // Kept for display logic
  YearOfPublication?: number; // Kept for display logic
}

// Matches the `feedback` table schema
export interface Feedback {
  FeedbackID: string; // Changed to string (varchar(10))
  UserID?: number | null; // Changed from UserId, made nullable
  BookID?: string | null; // Changed to string (varchar(10)), made nullable
  Rating?: number | null; // CHECK constraint handled by DB
  Comments?: string | null; // Changed from Comment, made nullable
  Date: Date; // Changed from FeedbackDate
  // Removed CreatedAt, UpdatedAt
  // Optional joined data
  Username?: string; // Corresponds to User.Name
  BookTitle?: string;
}

// Matches the `author` table schema
export interface Author {
  AuthorID: number;
  Name: string;
  Country?: string | null; // Added
  DateOfBirth?: Date | null; // Added
  // Removed Biography, CreatedAt, UpdatedAt
}

// Matches the `category` table schema
export interface Category {
  CategoryID: string; // Changed to string (varchar(10))
  CategoryName: string; // Changed from Name
  Description?: string | null;
  // Removed CreatedAt, UpdatedAt
}

// Matches the `librarybranch` table schema
export interface Branch {
  BranchID: number;
  BranchName: string; // Changed from Name
  Location?: string | null;
  ContactNumber?: string | null; // Added
  // Removed CreatedAt, UpdatedAt
}

// Matches the `admin` table schema
export interface Admin {
    AdminId: number;
    Name: string;
    Email: string;
    // Password hash should not be exposed
    Role: 'Librarian' | 'Assistant' | 'Manager';
}

// Matches the `publisher` table schema
export interface Publisher {
    PublisherID: number;
    Name: string;
    Address?: string | null;
    ContactNo?: string | null;
}

// Matches the `event` table schema
export interface Event {
    EventID: number;
    EventName: string;
    Date: Date;
    Time: string; // Store time as string (HH:MM:SS)
    Location?: string | null;
    Description?: string | null;
}

// Matches the `notification` table schema
export interface Notification {
    NotificationID: number;
    UserID?: number | null;
    Message: string;
    NotificationDate?: Date | null; // Timestamp will be handled by DB default
    Status?: 'Read' | 'Unread' | null;
}

// Matches the `penalty` table schema
export interface Penalty {
    PenaltyID: number;
    UserID?: number | null;
    LoanID?: number | null;
    Amount: number; // decimal(5,2)
    Reason?: string | null;
}

// Matches the `systemlog` table schema
export interface SystemLog {
    LogID: number;
    AdminID?: number | null;
    ActionDescription: string;
    Timestamp?: Date | null; // Timestamp will be handled by DB default
}
