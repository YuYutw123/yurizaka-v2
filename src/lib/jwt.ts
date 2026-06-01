import jwt from "jsonwebtoken";
import type { UserRole } from "@/types/user";

const JWT_SECRET = process.env.JWT_SECRET || "";

export function signToken(payload: { id: string; role: UserRole }) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: "1d" });
}

export function verifyToken(token: string) {
    return jwt.verify(token, JWT_SECRET) as { id: string; role: UserRole };
}