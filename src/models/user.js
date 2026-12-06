import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        unique: true,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ["student", "educator"],
        default: "student"
    },
    verified: {
        type: Boolean,
        default: false
    },
    enrolledCourses: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Course"
        }
    ],
    refreshToken: {
        type: String,
        default: null
    }
}, { timestamps: true })

userSchema.methods.getAccessToken = function () {
    return jwt.sign(
        { id: this._id, role: this.role},
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: "15m" }
    )
}

userSchema.methods.getRefreshToken = function () {
    return jwt.sign(
        { id: this._id },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: "7d" }
    )
}

const User = mongoose.model("User", userSchema);

export default User;