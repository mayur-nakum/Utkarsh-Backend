import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./src/config/connectDB.js";

import authRouter from "./src/router/auth.js";
import courseRouter from "./src/router/course.js";
import educatorRouter from "./src/router/educator.js";
import studentRouter from "./src/router/student.js";
import { stripeWebhook } from "./src/controllers/student.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }))
app.use(cookieParser());
app.use("/stripe", express.raw({ type: "application/json" }), stripeWebhook);
app.use(express.json());

app.use("/api/auth", authRouter);
app.use("/api/courses", courseRouter);
app.use("/api/educator", educatorRouter);
app.use("/api/student", studentRouter);

app.use((err, req, res, next) => {
    const { statusCode = 500, message = "Something went wrong!" } = err;
    res.status(statusCode).json({ message });
})

await connectDB();

app.listen(process.env.PORT, () => {
    console.log(`Server running at ${process.env.PORT}`);
})

export default app;
