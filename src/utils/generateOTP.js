import crypto from "crypto";

export const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
}

export const OTPhtml = (otp) => {
    return `
    <div style="font-family: Consolas, sans-serif; text-align: center;">
        <h3>Your OTP Code</h3>
        <h1 style="letter-spacing: 5px; color: blue;">${otp}</h1>
        <p>Do not share it with anyone.</p>
    </div>
    `
}