// src/lib/db.ts
import mysql from 'mysql2/promise';

// Database connection configuration - replace with your actual credentials
// It's highly recommended to use environment variables for sensitive data
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'AnshumanPreetiYatharth102611*',
  database: process.env.DB_NAME || 'library_management_system',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

let pool: mysql.Pool | null = null;

function getPool() {
  if (!pool) {
    try {
        pool = mysql.createPool(dbConfig);
        console.log("MySQL Pool created successfully.");

        // Optional: Test the connection immediately
        pool.getConnection()
          .then(connection => {
            console.log("Successfully connected to the database.");
            connection.release();
          })
          .catch(err => {
            console.error("Error getting connection from pool:", err);
             // Consider if you want to reset pool or exit application based on error
            pool = null; // Reset pool on initial connection failure
          });

    } catch (error) {
        console.error("Failed to create MySQL Pool:", error);
        // Depending on the error, you might want to retry or exit
    }
  }
  return pool;
}


// Function to execute queries safely
export async function query<T>(sql: string, params?: any[]): Promise<T> {
  const poolInstance = getPool();
   if (!poolInstance) {
    throw new Error("Database connection pool is not available.");
  }
  let connection: mysql.PoolConnection | null = null;
  try {
    connection = await poolInstance.getConnection();
    const [results] = await connection.execute(sql, params);
    return results as T;
  } catch (error) {
    console.error('Database query error:', error);
    // Consider more specific error handling or re-throwing
    throw new Error(`Database query failed: ${(error as Error).message}`);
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
CREATE TABLE Books (
    BookID INT AUTO_INCREMENT PRIMARY KEY,
    Title VARCHAR(255) NOT NULL,
    Genre VARCHAR(100),
    ISBN VARCHAR(20) UNIQUE,
    YearOfPublication INT,
    TotalCopies INT DEFAULT 1,
    AvailableCopies INT DEFAULT 1, -- Added for loan tracking
    BranchID INT, -- Assuming Branch table exists
    AuthorID INT, -- Assuming Author table exists
    CategoryID INT, -- Assuming Category table exists
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    -- Add FOREIGN KEY constraints if linking to other tables
    -- FOREIGN KEY (AuthorID) REFERENCES Authors(AuthorID),
    -- FOREIGN KEY (CategoryID) REFERENCES Categories(CategoryID),
    -- FOREIGN KEY (BranchID) REFERENCES Branches(BranchID)
);
*/

// Example User table structure (adjust as needed):
/*
CREATE TABLE Users (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    Username VARCHAR(100) UNIQUE NOT NULL,
    PasswordHash VARCHAR(255) NOT NULL, -- Store hashed passwords, not plain text!
    Email VARCHAR(255) UNIQUE NOT NULL,
    FirstName VARCHAR(100),
    LastName VARCHAR(100),
    Role ENUM('user', 'admin') DEFAULT 'user',
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
*/

// Add other tables like Loans, Reservations, Wishlist, Feedback etc. as needed.
