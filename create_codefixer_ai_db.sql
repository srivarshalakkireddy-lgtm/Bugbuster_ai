CREATE DATABASE codefixer_ai;
USE codefixer_ai;

CREATE TABLE Users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE CodeSessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  language VARCHAR(50),
  code TEXT,
  output TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES Users(id)
);

CREATE TABLE AIErrorLogs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT,
  error_message TEXT,
  suggestion TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES CodeSessions(id)
);

CREATE TABLE Bugs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255),
  description TEXT,
  status VARCHAR(50) DEFAULT 'open',
  source ENUM('manual', 'AI') DEFAULT 'manual',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
USE codefixer_ai;
SELECT * FROM CodeSessions ORDER BY id DESC LIMIT 5;
SELECT * FROM CodeSessions ORDER BY id DESC LIMIT 5;