import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";

export const isLogin = (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) throw new AppError(401, "Please login to continue");

    try {
        req.user = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        next();
    } catch (err) {
        throw new AppError(401, err.name === "TokenExpiredError" ? "Token expired" : "Invalid token")
    }
}

export const authorize = (role) => (req, res, next) => {
    if(req.user.role !== role) 
        throw new AppError(403, `Only ${role} can access this`)
    next();
}
