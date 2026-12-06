import mongoose from "mongoose";

const lecturesSchema = new mongoose.Schema({
    lectureId: { type: String, required: true },
    title: { type: String, required: true },
    duration: { type: Number, required: true },
    url: { type: String, required: true },
    isPreviewFree: { type: Boolean, required: true }
}, { _id: false })

const unitsSchema = new mongoose.Schema({
    unitId: { type: String, required: true },
    name: { type: String, required: true },
    lectures: [lecturesSchema]
}, { _id: false })

const courseSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    thumbnail: { type: String, required: true },
    price: { type: Number, required: true },
    units: [unitsSchema],
    ratings: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        rating: { type: Number, min: 1, max: 5 },
        _id: false
    }],
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    educator: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
}, { timestamps: true })

const Course = mongoose.model("Course", courseSchema);

export default Course;