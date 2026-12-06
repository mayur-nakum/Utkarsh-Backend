import mongoose from "mongoose";

const progressSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Course",
        required: true
    },
    completedLectures: [{
        type: String
    }],
    courseCompleted: {
        type: Boolean,
        default: false
    }
})

const Progress = mongoose.model("Progress", progressSchema);

export default Progress;