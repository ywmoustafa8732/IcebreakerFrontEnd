export interface Post {
  id: string;
  userId: string;
  userName: string;
  userProfilePicture?: string;
  content: string;
  timestamp: string;
  likes: number;
  likedBy: string[];
}

export interface CreatePostRequest {
  userId: string;
  content: string;
}

