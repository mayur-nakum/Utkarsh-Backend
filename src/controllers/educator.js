import cloudinary from "../config/cloudinary.js";
import Category from "../models/category.js";
import Course from "../models/course.js";

export const addCourse = async (req, res) => {
    const courseData = req.body;

    const uploadResult = await cloudinary.uploader.upload(req.file.path);
    courseData.thumbnail = uploadResult.secure_url;
    courseData.educator = req.user.id;
    const category = await Category.findOne({ slug: req.body.category });
    courseData.category = category._id;
    await Course.create(courseData);

    res.json({ message: "Course Added" });
}

export const dashboard = async (req, res) => {
    const courses = await Course.find({ educator: req.user.id })
        .select("-educator -ratings").
        populate("category", "name").lean();

    const totalEnrollments = courses.reduce((total, course) => 
        total + course.enrolledStudents.length, 0
    );

    const totalEarnings = courses.reduce((total, course) => 
        total + (course.price * course.enrolledStudents.length), 0
    );

    res.json({
        courses,
        totalCourses: courses.length,
        totalEnrollments,
        totalEarnings
    });
}
