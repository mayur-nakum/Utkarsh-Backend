import express from "express";
import wrapCatch from "../utils/wrapCatch.js";
import { allCourse, courseById, getCategory, topCourses } from "../controllers/course.js";

const router = express.Router();

router.get("/all", wrapCatch(allCourse));
router.get("/all/:slug", wrapCatch(allCourse));
router.get("/top-courses", wrapCatch(topCourses));
router.get("/category", wrapCatch(getCategory));
router.get("/:id", wrapCatch(courseById));

export default router;