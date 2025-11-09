/**
 * User Profile Types
 */

export type EducationLevel = 'high_school' | 'undergraduate' | 'graduate' | 'postdoc' | 'other';

export interface UserProfile {
  // Basic Information
  name: string;
  email: string; // From Gmail OAuth
  profilePictureUrl?: string;
  linkCount?: number;
  
  // Education
  currentSchool: string;
  educationLevel: EducationLevel;
  graduationYear: number;
  
  // Previous Education (optional)
  highSchool?: string;
  
  // Research
  researchInterests: string[];
  researchDescription?: string;
  
  // Visibility
  isPublic: boolean; // Whether profile is discoverable by others
  
  // Metadata
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileFormData {
  name: string;
  currentSchool: string;
  educationLevel: EducationLevel;
  graduationYear: number;
  highSchool?: string;
  researchInterests: string;
  researchDescription?: string;
  isPublic: boolean;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderProfilePicture?: string;
  receiverId: string;
  subject: string;
  message: string;
  timestamp: string;
  read: boolean;
}

