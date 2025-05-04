// src/lib/db.ts
import mysql from 'mysql2/promise';

// Database connection configuration - replace with your actual credentials
// It's highly recommended to use environment variables for sensitive data
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'AnshumanPreetiYatharth102611*', // User provided password
  database: process.env.DB_NAME || 'library_management_system',
  port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 3306, // Default MySQL port
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10000 // Add a connection timeout (10 seconds)
};

let pool: mysql.Pool | null = null;
let poolCreationFailed = false; // Flag to prevent repeated creation attempts after failure

function getPool(): mysql.Pool | null {
  if (poolCreationFailed) {
      console.error("MySQL Pool creation previously failed. Not attempting to recreate.");
      return null;
  }
  if (!pool) {
    try {
        console.log(`Attempting to create MySQL Pool with config: host=${dbConfig.host}, port=${dbConfig.port}, user=${dbConfig.user}, database=${dbConfig.database}`);
        pool = mysql.createPool(dbConfig);
        console.log("MySQL Pool created successfully (initial check).");

        // Optional: Test the connection immediately - This might hide the pool if the initial test fails
        pool.getConnection()
          .then(connection => {
            console.log("Successfully got a connection from the pool.");
            connection.release();
          })
          .catch(err => {
            console.error("Error getting initial connection from pool:", err.message);
            // Log potential reasons for connection refusal
            if (err.code === 'ECONNREFUSED') {
                console.error("Connection refused. Potential reasons:");
                console.error(`  1. MySQL server is not running on ${dbConfig.host}:${dbConfig.port}.`);
                console.error("  2. Firewall is blocking the connection.");
                console.error("  3. Incorrect host or port configuration.");
            } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
                 console.error("Access denied. Check database username and password.");
            } else if (err.code === 'ER_BAD_DB_ERROR') {
                 console.error(`Database '${dbConfig.database}' does not exist.`);
            }
            poolCreationFailed = true; // Set flag after initial failure
            pool = null; // Reset pool on initial connection failure
          });

    } catch (error: any) {
        poolCreationFailed = true;
        console.error("Critical error during MySQL Pool creation:", error.message);
        pool = null; // Ensure pool is null on creation error
    }
  }
  return pool;
}


// Function to execute queries safely
export async function query<T>(sql: string, params?: any[]): Promise<T> {
  const poolInstance = getPool();
   if (!poolInstance) {
      const errorMessage = "Database connection pool is not available. Check previous logs for connection errors (e.g., ECONNREFUSED). Ensure MySQL server is running and accessible.";
      console.error(errorMessage);
      throw new Error(errorMessage); // Throw a more informative error
  }
  let connection: mysql.PoolConnection | null = null;
  try {
    connection = await poolInstance.getConnection();
    const [results] = await connection.execute(sql, params);
    return results as T;
  } catch (error: any) {
     console.error(`Database query error during execution of SQL: ${sql.substring(0, 100)}...`);
     console.error('Error Code:', error.code);
     console.error('Error Message:', error.message);

     // Provide more specific feedback based on common errors
     let userFriendlyMessage = `Database query failed: ${error.message}`;
      if (error.code === 'ECONNREFUSED') {
        userFriendlyMessage = `Database connection refused. Is the MySQL server running on ${dbConfig.host}:${dbConfig.port} and accessible?`;
      } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
        userFriendlyMessage = "Database access denied. Please check your database username and password.";
      } else if (error.code === 'ER_BAD_DB_ERROR') {
        userFriendlyMessage = `Database '${dbConfig.database}' not found. Please ensure it exists.`;
      } else if (error.code === 'ER_NO_SUCH_TABLE' || error.message.includes('doesn\'t exist')) {
          userFriendlyMessage = `Database table error: ${error.message}. Have you run the necessary migrations or table creation scripts?`;
      } else if (error.code === 'PROTOCOL_CONNECTION_LOST') {
          userFriendlyMessage = "Database connection lost. The server might have restarted or the connection timed out.";
          // Consider resetting the pool might help here, but could lead to cascading issues.
          // pool = null;
          // poolCreationFailed = false; // Allow recreation attempt next time? Risky.
      }

    throw new Error(userFriendlyMessage);
  } finally {
    if (connection) {
      connection.release(); // Ensure connection is always released
    }
  }
}

// Example of how to use it:
// import { query } from '@/lib/db';
// interface Book { BookID: number; Title: string; /* ... other fields */ }
// const books = await query<Book[]>('SELECT * FROM Books WHERE Genre = ?', ['Fiction']);
// const result = await query<{ affectedRows: number }>('INSERT INTO Books (...) VALUES (...)', [...values]);

// IMPORTANT: Remember to create the 'library_management_system' database
// and the necessary tables (Books, Users, Loans, etc.) in your MySQL server.
// Example Book table structure (adjust as needed):
/*
CREATE DATABASE IF NOT EXISTS library_management_system;
USE library_management_system;

CREATE TABLE IF NOT EXISTS Authors (
    AuthorID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(255) NOT NULL,
    Biography TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Categories (
    CategoryID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(100) UNIQUE NOT NULL,
    Description TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS Branches (
    BranchID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(150) NOT NULL,
    Location VARCHAR(255),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS Books (
    BookID INT AUTO_INCREMENT PRIMARY KEY,
    Title VARCHAR(255) NOT NULL,
    Genre VARCHAR(100),
    ISBN VARCHAR(20) UNIQUE,
    YearOfPublication INT,
    TotalCopies INT DEFAULT 1,
    AvailableCopies INT DEFAULT 1,
    BranchID INT,
    AuthorID INT,
    CategoryID INT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (AuthorID) REFERENCES Authors(AuthorID) ON DELETE SET NULL,
    FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID) ON DELETE SET NULL,
    FOREIGN KEY (BranchID) REFERENCES Branches(BranchID) ON DELETE SET NULL
);


CREATE TABLE IF NOT EXISTS Users (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    Username VARCHAR(100) UNIQUE NOT NULL,
    PasswordHash VARCHAR(255) NOT NULL,
    Email VARCHAR(255) UNIQUE NOT NULL,
    FirstName VARCHAR(100),
    LastName VARCHAR(100),
    Role ENUM('user', 'admin') DEFAULT 'user',
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default users (Use secure password hashing in real application!)
-- Passwords here are 'admin' and 'user' for MVP. HASH THESE PROPERLY in production.
INSERT IGNORE INTO Users (Username, PasswordHash, Email, Role) VALUES
('admin', 'admin', 'admin@libradesk.com', 'admin'), -- Replace 'admin' hash
('user', 'user', 'user@libradesk.com', 'user');      -- Replace 'user' hash


CREATE TABLE IF NOT EXISTS Loans (
    LoanID INT AUTO_INCREMENT PRIMARY KEY,
    BookID INT NOT NULL,
    UserID INT NOT NULL,
    LoanDate DATETIME NOT NULL,
    DueDate DATETIME NOT NULL,
    ReturnDate DATETIME,
    Status ENUM('borrowed', 'returned', 'overdue') DEFAULT 'borrowed',
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (BookID) REFERENCES Books(BookID) ON DELETE CASCADE, -- Cascade delete loans if book is deleted
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE -- Cascade delete loans if user is deleted
);

CREATE TABLE IF NOT EXISTS Reservations (
    ReservationID INT AUTO_INCREMENT PRIMARY KEY,
    BookID INT NOT NULL,
    UserID INT NOT NULL,
    ReservationDate DATETIME NOT NULL,
    Status ENUM('active', 'fulfilled', 'cancelled', 'expired') DEFAULT 'active',
    FulfilledDate DATETIME, -- When the book became available for this user
    ExpiryDate DATETIME, -- When the reservation pickup window expires
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (BookID) REFERENCES Books(BookID) ON DELETE CASCADE,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Wishlist (
    WishlistItemID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,
    BookID INT NOT NULL,
    AddedDate DATETIME NOT NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (BookID) REFERENCES Books(BookID) ON DELETE CASCADE,
    UNIQUE KEY user_book_wishlist (UserID, BookID) -- Prevent duplicates per user
);

CREATE TABLE IF NOT EXISTS Feedback (
    FeedbackID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,
    BookID INT, -- Optional, can be NULL for general feedback
    Rating INT CHECK (Rating IS NULL OR (Rating >= 1 AND Rating <= 5)),
    Comment TEXT NOT NULL,
    FeedbackDate DATETIME NOT NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (BookID) REFERENCES Books(BookID) ON DELETE SET NULL -- Keep feedback even if book deleted
);

*/
