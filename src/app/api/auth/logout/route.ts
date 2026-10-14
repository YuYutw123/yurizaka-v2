import { NextResponse } from "next/server";
import { apiErrors as apiStr } from "@/lib/strings";

export async function POST() {
    const res = NextResponse.json({ message: apiStr.loggedOut });
    res.cookies.set("token", "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: new Date(0),
    });
    return res;
}