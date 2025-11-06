export interface PostComment {
  id: string;
  userId: string;
  userName: string;
  userProfilePicture?: string;
  content: string;
  timestamp: string;
}

export interface Post {
  id: string;
  userId: string;
  userName: string;
  userProfilePicture?: string;
  content: string;
  imageUrl?: string;
  timestamp: string;
  likes: number;
  likedBy: string[];
  comments: PostComment[];
}

export interface CreatePostRequest {
  userId: string;
  content: string;
  imageUrl?: string;
}

