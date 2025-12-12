import { UserProfile, SessionData } from '../types';
import { getCurrentUser } from './authService';

const KEYS = {
  PROFILES: 'talktok_profiles', // JSON object { "username": UserProfile }
  SESSIONS: 'talktok_sessions', // Array of SessionData
};

export const saveProfile = (profile: UserProfile): void => {
  const username = getCurrentUser();
  if (!username) return;

  const data = localStorage.getItem(KEYS.PROFILES);
  const profiles = data ? JSON.parse(data) : {};
  
  // Ensure we link profile to username
  profile.username = username;
  profiles[username] = profile;
  
  localStorage.setItem(KEYS.PROFILES, JSON.stringify(profiles));
};

export const getProfile = (): UserProfile | null => {
  const username = getCurrentUser();
  if (!username) return null;

  const data = localStorage.getItem(KEYS.PROFILES);
  const profiles = data ? JSON.parse(data) : {};
  return profiles[username] || null;
};

export const saveSession = (session: SessionData): void => {
  const username = getCurrentUser();
  if (!username) return;

  const sessions = getAllSessionsRaw();
  session.username = username;
  sessions.push(session);
  localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
};

// Helper to get all sessions for all users (internal use)
const getAllSessionsRaw = (): SessionData[] => {
  const data = localStorage.getItem(KEYS.SESSIONS);
  return data ? JSON.parse(data) : [];
};

export const getSessions = (): SessionData[] => {
  const username = getCurrentUser();
  if (!username) return [];

  const sessions = getAllSessionsRaw();
  return sessions.filter(s => s.username === username);
};

export const clearData = (): void => {
  // Only clears current user data in a real app, 
  // but for simplicity/privacy in this demo we could clear specific keys if needed.
  // Generally logout is enough.
};
