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
  connectionLimit: 10, // Limit the number of connections
  queueLimit: 0, // No limit on the queue
  connectTimeout: 15000 // Increase connection timeout to 15 seconds
};

let pool: mysql.Pool | null = null;

function getPool(): mysql.Pool {
  if (!pool) {
    try {
      console.log(`Attempting to create MySQL Pool with config: host=${dbConfig.host}, port=${dbConfig.port}, user=${dbConfig.user}, database=${dbConfig.database}`);
      pool = mysql.createPool(dbConfig);
      console.log("MySQL Pool created. Connection attempts will be made when queries are executed.");

      // Optional: Add an event listener for errors on the pool itself
      pool.on('error', (err) => {
        console.error('MySQL Pool Error:', err.code, err.message);
        // Depending on the error, you might want to attempt to recreate the pool or exit
         if (err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'POOL_CLOSED') {
             console.error('Database connection lost or pool closed. Attempting to reset pool (optional).');
             pool = null; // Reset pool to allow recreation on next query
         }
      });

    } catch (error: any) {
      console.error("CRITICAL ERROR during MySQL Pool creation:", error.message);
      // If createPool itself fails, pool will remain null. We should throw here.
      throw new Error(`Failed to create database pool: ${error.message}`);
    }
  }
   if (!pool) {
     // This case should theoretically not be reached if createPool succeeded or threw
     throw new Error("Database pool is unexpectedly null after creation attempt.");
   }
  return pool;
}


// Function to execute queries safely
export async function query<T>(sql: string, params?: any[]): Promise<T> {
  let poolInstance: mysql.Pool;
  try {
      poolInstance = getPool(); // Get or create the pool
  } catch (poolError: any) {
      // Catch errors from getPool (e.g., critical creation failure)
      console.error("Failed to get database pool:", poolError.message);
      throw poolError; // Re-throw the error
  }

  let connection: mysql.PoolConnection | null = null;
  try {
    // Attempt to get a connection from the pool
    console.log(`Attempting to get connection for query: ${sql.substring(0, 50)}...`);
    connection = await poolInstance.getConnection();
    console.log(`Connection acquired (ID: ${connection.threadId}). Executing query...`);

    const [results] = await connection.execute(sql, params);
    console.log(`Query executed successfully. Releasing connection (ID: ${connection.threadId}).`);
    connection.release(); // Release connection immediately after successful execution
    connection = null; // Prevent double release in finally block
    return results as T;

  } catch (error: any) {
     console.error(`Database query error during execution of SQL: ${sql.substring(0, 100)}...`);
     console.error('Error Code:', error.code);
     console.error('Error Message:', error.message);
     // console.error('Stack Trace:', error.stack); // Optionally log the full stack trace for debugging

     // Provide more specific feedback based on common errors
     let userFriendlyMessage = `Database query failed: ${error.message}`;
      if (error.code === 'ECONNREFUSED') {
        // Make this message very explicit about the external nature of the problem
        userFriendlyMessage = `Database connection refused. This usually means the application could not reach the MySQL server at ${dbConfig.host}:${dbConfig.port}. Please check the following:\n1. Is the MySQL server running?\n2. Is the host ('${dbConfig.host}') and port ('${dbConfig.port}') configuration correct?\n3. Is a firewall blocking the connection between the application and the database server?`;
        console.error("Detailed ECONNREFUSED Check: Verify MySQL service status, network connectivity between app and DB server, and firewall rules.");
      } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
        userFriendlyMessage = `Database access denied for user '${dbConfig.user}'. Please double-check the database username and password configuration. Also ensure the user has appropriate privileges for the '${dbConfig.database}' database.`;
      } else if (error.code === 'ER_BAD_DB_ERROR') {
        userFriendlyMessage = `Database '${dbConfig.database}' not found. Please ensure the database exists on the server at ${dbConfig.host}.`;
      } else if (error.code === 'ER_NO_SUCH_TABLE' || (error.message && error.message.includes('doesn\'t exist'))) {
          userFriendlyMessage = `Database table error: ${error.message}. Have you run the necessary migrations or SQL scripts to create the required tables (e.g., Books, Users, Loans)?`;
      } else if (error.code === 'PROTOCOL_CONNECTION_LOST') {
          userFriendlyMessage = "Database connection lost. The server might have restarted, the connection timed out, or the connection limit was reached.";
          // Consider if pool reset is needed, but be cautious
          console.error("PROTOCOL_CONNECTION_LOST occurred. Resetting pool reference.");
          pool = null; // Reset pool to force recreation
      } else if (error.code === 'POOL_CLOSED') {
            userFriendlyMessage = "Database connection pool was closed. Attempting to reconnect.";
            console.error("POOL_CLOSED occurred. Resetting pool reference.");
            pool = null; // Reset pool to force recreation
      } else if (error.code === 'ETIMEDOUT' || error.code === 'ESOCKETTIMEDOUT') {
          userFriendlyMessage = `Database connection timed out while trying to connect to ${dbConfig.host}:${dbConfig.port}. Check network latency or increase 'connectTimeout' in dbConfig if needed. Current timeout: ${dbConfig.connectTimeout}ms.`;
      } else if (error.code === 'ER_PARSE_ERROR') {
          userFriendlyMessage = `SQL Syntax Error: ${error.message}. Check the SQL query for correctness.`;
          console.error("Faulty SQL:", sql); // Log the problematic SQL
          console.error("Parameters:", params);
      }

    // Ensure connection is released even if execute fails
    if (connection) {
        console.log(`Releasing connection (ID: ${connection.threadId}) after error.`);
        connection.release();
    }

    throw new Error(userFriendlyMessage); // Throw the potentially enhanced message
  } finally {
    // Final check to release connection if it wasn't released after success or error
    if (connection) {
      console.warn(`Connection (ID: ${connection.threadId}) was not released properly, releasing in finally block.`);
      connection.release();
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
// Ensure the MySQL server is running and accessible from your application container/host.

// Example Schema Creation Statements (ensure these are run on your DB):
/*
CREATE DATABASE IF NOT EXISTS library_management_system;
USE library_management_system;

-- Drop existing tables if necessary (use with caution in development!)
-- DROP TABLE IF EXISTS Feedback, Wishlist, Reservations, Loans, Users, Books, Categories, Authors, Branches;

-- Authors Table
CREATE TABLE IF NOT EXISTS Authors (
    AuthorID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(255) NOT NULL,
    Biography TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `idx_author_name` (`Name`)
);

-- Categories Table
CREATE TABLE IF NOT EXISTS Categories (
    CategoryID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(100) UNIQUE NOT NULL,
    Description TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Branches Table
CREATE TABLE IF NOT EXISTS Branches (
    BranchID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(150) NOT NULL,
    Location VARCHAR(255),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Books Table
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
    FOREIGN KEY (BranchID) REFERENCES Branches(BranchID) ON DELETE SET NULL,
    INDEX `idx_book_title` (`Title`),
    INDEX `idx_book_isbn` (`ISBN`)
);

-- Users Table
CREATE TABLE IF NOT EXISTS Users (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    Username VARCHAR(100) UNIQUE NOT NULL,
    PasswordHash VARCHAR(255) NOT NULL,
    Email VARCHAR(255) UNIQUE NOT NULL,
    FirstName VARCHAR(100),
    LastName VARCHAR(100),
    Role ENUM('user', 'admin') DEFAULT 'user',
    MembershipType ENUM('regular', 'premium') DEFAULT 'regular', -- Added MembershipType
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default users (Replace hashes with secure ones!)
-- Passwords: 'admin' and 'user' (BCrypt hashes generated for these)
-- Generate secure hashes using a library like bcrypt in your setup script/environment.
-- Example: bcrypt.hashSync('admin', 10) and bcrypt.hashSync('user', 10)
INSERT IGNORE INTO Users (Username, PasswordHash, Email, FirstName, LastName, Role, MembershipType) VALUES
('admin', '$2b$10$ PLACEHOLDER_ADMIN_HASH', 'admin@libradesk.com', 'Admin', 'User', 'admin', 'premium'), -- Replace hash
('user', '$2b$10$ PLACEHOLDER_USER_HASH', 'user@libradesk.com', 'Regular', 'User', 'user', 'regular');    -- Replace hash


-- Loans Table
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
    FOREIGN KEY (BookID) REFERENCES Books(BookID) ON DELETE RESTRICT,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE RESTRICT,
    INDEX `idx_loan_user_book` (`UserID`, `BookID`),
    INDEX `idx_loan_status_due` (`Status`, `DueDate`)
);

-- Reservations Table
CREATE TABLE IF NOT EXISTS Reservations (
    ReservationID INT AUTO_INCREMENT PRIMARY KEY,
    BookID INT NOT NULL,
    UserID INT NOT NULL,
    ReservationDate DATETIME NOT NULL,
    Status ENUM('active', 'fulfilled', 'cancelled', 'expired') DEFAULT 'active',
    FulfilledDate DATETIME,
    ExpiryDate DATETIME,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (BookID) REFERENCES Books(BookID) ON DELETE CASCADE,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    UNIQUE KEY `idx_reservation_user_book_active` (`UserID`, `BookID`, `Status`),
    INDEX `idx_reservation_status_date` (`Status`, `ReservationDate`)
);

-- Wishlist Table
CREATE TABLE IF NOT EXISTS Wishlist (
    WishlistItemID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,
    BookID INT NOT NULL,
    AddedDate DATETIME NOT NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (BookID) REFERENCES Books(BookID) ON DELETE CASCADE,
    UNIQUE KEY `idx_wishlist_user_book` (UserID, BookID)
);

-- Feedback Table
CREATE TABLE IF NOT EXISTS Feedback (
    FeedbackID INT AUTO_INCREMENT PRIMARY KEY,
    UserID INT NOT NULL,
    BookID INT,
    Rating INT CHECK (Rating IS NULL OR (Rating >= 1 AND Rating <= 5)),
    Comment TEXT NOT NULL,
    FeedbackDate DATETIME NOT NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (BookID) REFERENCES Books(BookID) ON DELETE SET NULL,
    INDEX `idx_feedback_book` (`BookID`),
    INDEX `idx_feedback_user` (`UserID`)
);

*/
