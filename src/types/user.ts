export type UserRole = "admin" | "editor" | "author" | "viewer" | "writer";

export interface User {
    id: string; // UUID
    username: string;
    email: string;
    role: UserRole;
    avatarUrl?: string;
    bio?: string;
    createdAt: string;
    updatedAt: string;
    is_suspended?: boolean;
}