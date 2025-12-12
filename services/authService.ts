import { User } from '../types';

const KEYS = {
  USERS: 'talktok_users', // JSON object { "username": "password" }
  CURRENT_USER: 'talktok_current_user', // string (username)
};

// Simulate backend database call
const getUsersDB = (): Record<string, string> => {
  const data = localStorage.getItem(KEYS.USERS);
  return data ? JSON.parse(data) : {};
};

const saveUsersDB = (db: Record<string, string>) => {
  localStorage.setItem(KEYS.USERS, JSON.stringify(db));
};

export const signUp = (username: string, password: string): boolean => {
  const db = getUsersDB();
  if (db[username]) {
    return false; // User already exists
  }
  db[username] = password;
  saveUsersDB(db);
  localStorage.setItem(KEYS.CURRENT_USER, username);
  return true;
};

export const signIn = (username: string, password: string): boolean => {
  const db = getUsersDB();
  if (db[username] === password) {
    localStorage.setItem(KEYS.CURRENT_USER, username);
    return true;
  }
  return false;
};

export const signOut = () => {
  localStorage.removeItem(KEYS.CURRENT_USER);
};

export const getCurrentUser = (): string | null => {
  return localStorage.getItem(KEYS.CURRENT_USER);
};
