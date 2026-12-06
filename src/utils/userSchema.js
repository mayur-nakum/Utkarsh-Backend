import z from "zod";

const name = z.string().min(2, "Name must be at least 2 characters")
const email = z.email("Please provide valid email address")
const password = z.string().min(6, "Password must be at least 6 characters")
const otp = z.string().regex(/^\d{6}$/, "OTP must be 6 digits")

export const loginShcema = z.object({
    email,
    password
})

export const signupSchema = z.object({
    name,
    email,
    password
})

export const OtpSchema = z.object({
    email,
    otp
})
