import express from "express";
import validation from "../middleware/validation.js";
import courseSchema from "../utils/courseSchema.js";
import upload from "../config/multer.js";
import wrapCatch from "../utils/wrapCatch.js";
import { authorize, isLogin } from "../middleware/isLogin.js";
import { addCourse, dashboard } from "../controllers/educator.js";

const router = express.Router();

router.post("/course", isLogin, authorize("educator"),
    upload.single("thumbnail"), validation(courseSchema), wrapCatch(addCourse));

router.get("/dashboard", isLogin, authorize("educator"), wrapCatch(dashboard));

export default router;  