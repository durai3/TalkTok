export interface User {
  username: string;
  password?: string; // stored for mock auth
}

export interface UserProfile {
  username: string; // Foreign key to User
  name: string;
  hasResume: boolean;
  resumeSkills: string[];
  resumeExperience: string; // Summary of experience
}

export interface SessionData {
  id: string;
  username: string; // Foreign key to User
  timestamp: number;
  role: string;
  company: string;
  jobDescription?: string;
  interactions: Interaction[];
}

export interface Interaction {
  question: string;
  answerAudioBase64?: string;
  answerTranscript: string;
  feedback: Feedback;
}

export interface Feedback {
  score: number;
  weakPoints: string[];
  improvementTip: string;
  followUpQuestion: string;
}

export enum AppView {
  LOADING = 'LOADING',
  AUTH = 'AUTH',
  ONBOARDING = 'ONBOARDING',
  DASHBOARD = 'DASHBOARD',
  SETUP = 'SETUP',
  INTERVIEW = 'INTERVIEW',
}
