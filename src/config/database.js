/**
 * Database Configuration and Initialization
 *
 * This module handles SQLite database connection, schema creation, and initialization.
 * Uses better-sqlite3 for synchronous, high-performance database operations.
 */

const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

// Get database path from environment or use default
const DATABASE_PATH = process.env.DATABASE_PATH || './data/pastes.db';

/**
 * Ensure the directory for the database file exists
 */
function ensureDatabaseDirectory() {
  const dbDir = path.dirname(DATABASE_PATH);

  if (!fs.existsSync(dbDir)) {
    try {
      fs.mkdirSync(dbDir, { recursive: true });
      console.log(`Created database directory: ${dbDir}`);
    } catch (error) {
      console.error(`Failed to create database directory: ${error.message}`);
      throw error;
    }
  }
}

/**
 * Initialize the database schema
 * Creates the pastes table and necessary indexes if they don't exist
 *
 * @param {Database} db - The database instance
 */
function initializeSchema(db) {
  try {
    // Create pastes table
    // Stores all paste data with password protection and expiration support
    db.exec(`
      CREATE TABLE IF NOT EXISTS pastes (
        id TEXT PRIMARY KEY,              -- Short unique ID (generated with nanoid)
        title TEXT,                       -- Optional paste title
        content TEXT NOT NULL,            -- Raw Markdown content
        password_hash TEXT NOT NULL,      -- bcrypt hash of edit password
        created_at INTEGER NOT NULL,      -- Unix timestamp (milliseconds)
        expires_at INTEGER,               -- Unix timestamp (NULL = never expires)
        view_count INTEGER DEFAULT 0,     -- Number of times paste has been viewed
        last_viewed_at INTEGER            -- Last view timestamp (Unix milliseconds)
      )
    `);

    // Create index on expires_at for efficient expiration cleanup
    // Used by the background cleanup job to quickly find expired pastes
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_expires_at
      ON pastes(expires_at)
    `);

    // Create index on created_at for sorting and time-based queries
    // Useful for displaying recent pastes or analytics
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_created_at
      ON pastes(created_at)
    `);

    console.log('Database schema initialized successfully');
  } catch (error) {
    console.error(`Failed to initialize database schema: ${error.message}`);
    throw error;
  }
}

/**
 * Configure database for optimal performance and reliability
 *
 * @param {Database} db - The database instance
 */
function configureDatabase(db) {
  try {
    // Enable Write-Ahead Logging (WAL) mode for better concurrency
    // WAL mode allows multiple readers and one writer at the same time
    // This improves performance for applications with concurrent read/write operations
    db.pragma('journal_mode = WAL');

    // Enable foreign keys (good practice, even if not used yet)
    db.pragma('foreign_keys = ON');

    // Set synchronous mode to NORMAL for better performance
    // NORMAL is safe with WAL mode and faster than FULL
    db.pragma('synchronous = NORMAL');

    // Set a reasonable cache size (negative value = KB, positive = pages)
    // -8000 = 8MB cache
    db.pragma('cache_size = -8000');

    console.log('Database configuration applied successfully');
  } catch (error) {
    console.error(`Failed to configure database: ${error.message}`);
    throw error;
  }
}

/**
 * Initialize and return the database instance
 * This function is called once when the application starts
 *
 * @returns {Database} - Configured SQLite database instance
 */
function initializeDatabase() {
  try {
    // Ensure database directory exists
    ensureDatabaseDirectory();

    // Create database connection
    const db = new Database(DATABASE_PATH, {
      verbose: process.env.NODE_ENV === 'development' ? console.log : null
    });

    console.log(`Connected to SQLite database at: ${DATABASE_PATH}`);

    // Configure database for performance
    configureDatabase(db);

    // Initialize schema
    initializeSchema(db);

    // Set up graceful shutdown
    process.on('SIGINT', () => {
      console.log('\nClosing database connection...');
      db.close();
      console.log('Database connection closed');
      process.exit(0);
    });

    process.on('SIGTERM', () => {
      console.log('\nClosing database connection...');
      db.close();
      console.log('Database connection closed');
      process.exit(0);
    });

    return db;
  } catch (error) {
    console.error(`Fatal error initializing database: ${error.message}`);
    throw error;
  }
}

// Initialize and export the database instance
// This creates a singleton database connection used throughout the application
let db;
try {
  db = initializeDatabase();
} catch (error) {
  console.error('Failed to initialize database. Application cannot start.');
  process.exit(1);
}

module.exports = db;
