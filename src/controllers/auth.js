import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Otp from "../models/otp.js";
import User from "../models/user.js";
import { generateOTP, OTPhtml } from "../utils/generateOTP.js";
import sendMail from "../utils/sendMail.js";
import AppError from "../utils/AppError.js";

const cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
};

const userData = (user) => {
    return {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        verified: user.verified
    }
}

export const signup = async (req, res) => {
    const { name, email, password, role = "student" } = req.body;

    const emailExists = await User.findOne({ email });
    if (emailExists) throw new AppError(409, "Email already exists")

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: passwordHash, role });

    const otp = generateOTP();
    const html = OTPhtml(otp);
    const otpHash = await bcrypt.hash(otp, 10)
    await Otp.create({ email, user: user._id, otpHash })

    await sendMail(email, "Your Verification OTP", html);

    res.status(201).json({
        message: "Signup successful. OTP sent to your email.",
        user: userData(user)
    })
}

export const verify = async (req, res) => {
    const { email, otp } = req.body;

    const emailOtp = await Otp.findOne({ email });
    if (!emailOtp) throw new AppError(401, "OTP not found");

    const checkOTP = await bcrypt.compare(otp, emailOtp.otpHash);
    if (!checkOTP) throw new AppError(400, "Invalid OTP");

    await Otp.deleteMany({ email });

    const user = await User.findById(emailOtp.user);
    user.verified = true;
    await user.save();

    const accessToken = await user.getAccessToken();
    const refreshToken = await user.getRefreshToken();
    user.refreshToken = await bcrypt.hash(refreshToken, 10);
    await user.save();

    res.cookie("refreshToken", refreshToken, cookieOptions)
    res.json({
        accessToken,
        message: "Email verified successfully",
        user: userData(user)
    })
}

export const login = async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) throw new AppError(401, "Invalid email or password");

    const checkPassword = await bcrypt.compare(password, user.password);
    if (!checkPassword) throw new AppError(401, "Invalid email or password");
    if (!user.verified) throw new AppError(403, "Email not verified");

    const accessToken = await user.getAccessToken();
    const refreshToken = await user.getRefreshToken();
    user.refreshToken = await bcrypt.hash(refreshToken, 10);
    await user.save();

    res.cookie("refreshToken", refreshToken, cookieOptions)
    res.json({
        accessToken,
        message: "Welcome back to Utkarsh",
        user: userData(user)
    })
}

export const refresh = async (req, res) => {
    const token = req.cookies.refreshToken;
    if (!token) throw new AppError(401, "No refresh token");

    const decode = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);

    const user = await User.findById(decode.id);
    if (!user || !user.refreshToken) throw new AppError(403, "Invalid refresh token");

    const isValid = await bcrypt.compare(token, user.refreshToken);
    if (!isValid) throw new AppError(403, "Invalid refresh token");

    const newAccessToken = await user.getAccessToken();
    const newRefreshToken = await user.getRefreshToken();
    user.refreshToken = await bcrypt.hash(newRefreshToken, 10);
    await user.save();

    res.cookie("refreshToken", newRefreshToken, cookieOptions);
    res.json({ accessToken: newAccessToken });
}

export const logout = async (req, res) => {
    await User.findByIdAndUpdate(req.user.id, { $unset: { refreshToken: 1 } });
    res.clearCookie("refreshToken", { ...cookieOptions, maxAge: undefined });
    res.json({ message: "Logout successful" });
}

export const getMe = async (req, res) => {
    const user = await User.findById(req.user.id);
    res.json({ user: userData(user) })
}
