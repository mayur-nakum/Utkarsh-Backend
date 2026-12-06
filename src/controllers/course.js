import Category from "../models/category.js";
import Course from "../models/course.js";
import AppError from "../utils/AppError.js";

const getAvgRating = (course) => {
    const totalRating = course.ratings?.reduce((total, r) => total + r.rating, 0);
    return totalRating / (course.ratings?.length || 1);
}

export const allCourse = async (req, res) => {
    const { slug } = req.params;
    const { src, limit } = req.query;
    const query = { title: { $regex: src || "", $options: "i" } };

    if (slug) {
        const category = await Category.findOne({ slug: slug }).select("_id");
        query.category = category._id
    }

    const courses = await Course.find(query)
        .select(["-units", "-enrolledStudents"])
        .populate("educator", "name")
        .populate("category", "name")
        .limit(Number(limit)).lean();

    const coursesWithAvgRating = courses.map(course => ({
        ...course, avgRating: getAvgRating(course)
    }))

    const totalCourses = await Course.countDocuments(query);

    res.json({ courses: coursesWithAvgRating, totalCourses });
}

export const courseById = async (req, res) => {
    const { id } = req.params;

    const course = await Course.findById(id)
        .populate("educator", "name")
        .populate("category", "name").lean();

    if (!course) throw new AppError(404, "Course data not found");

    course.units.forEach(unit => {
        unit.lectures.forEach(lecture => {
            if (!lecture.isPreviewFree) {
                lecture.url = "";
            }
        })
    })

    course.avgRating = getAvgRating(course);

    res.json({ course })
}

export const topCourses = async (req, res) => {
    const courses = await Course.find({})
        .populate("educator", "name")
        .populate("category", "name").lean();

    const topCourses = courses.map(course => ({
        ...course, avgRating: getAvgRating(course)
    })).sort((a, b) => b.avgRating - a.avgRating).slice(0, 3);

    res.json({ topCourses });
}

export const getCategory = async (req, res) => {
    const category = await Category.find({}).select(["-_id"]);
    res.json({ category });
}