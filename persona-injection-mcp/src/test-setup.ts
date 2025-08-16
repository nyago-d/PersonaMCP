// Test setup file
// This file is run before each test file

// Suppress console.log during tests unless explicitly needed
const originalConsoleLog = console.log;
const originalConsoleWarn = console.warn;

beforeEach(() => {
  // Suppress console output during tests
  console.log = jest.fn();
  console.warn = jest.fn();
});

afterEach(() => {
  // Restore console output after tests
  console.log = originalConsoleLog;
  console.warn = originalConsoleWarn;
});

// Global test timeout
jest.setTimeout(10000);