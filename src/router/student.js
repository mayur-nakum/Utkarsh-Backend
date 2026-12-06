import express from "express";
import wrapCatch from "../utils/wrapCatch.js";
import { authorize, isLogin } from "../middleware/isLogin.js";
import { courseProgress, courseRating, enrolledCourses, playerData, purchaseCourse } from "../controllers/student.js";

const router = express.Router();

router.get("/enrolled-courses", isLogin, authorize("student"), wrapCatch(enrolledCourses))
router.get("/player/:courseId/:lectureId", isLogin, authorize("student"), wrapCatch(playerData));

router.post("/purchase", isLogin, authorize("student"), wrapCatch(purchaseCourse));
router.post("/rating", isLogin, authorize("student"), wrapCatch(courseRating));
router.post("/progress", isLogin, authorize("student"), wrapCatch(courseProgress));

export default router;