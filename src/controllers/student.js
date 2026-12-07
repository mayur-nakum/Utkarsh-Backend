import User from "../models/user.js";
import Course from "../models/course.js";
import Purchase from "../models/purchase.js";
import AppError from "../utils/AppError.js";
import Stripe from "stripe";
import Progress from "../models/progress.js";

const stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY);

const getProgressPercentage = (course, courseProgress) => {
    const totalLectures = course.units.reduce((total, unit) =>
        total + unit.lectures.length, 0
    );

    const totalCompletedLectures = courseProgress?.completedLectures?.length ?? 0;

    return Math.round((totalCompletedLectures * 100) / totalLectures);
}

export const enrolledCourses = async (req, res) => {
    const user = await User.findById(req.user.id)
        .populate({
            path: "enrolledCourses",
            select: "-enrolledStudents -ratings",
            populate: [
                { path: "educator", select: "name" },
                { path: "category", select: "name" },
            ]
        }).lean();


    const progress = await Progress.find({ user })

    const enrolledCourses = user.enrolledCourses.map(course => {
        const courseProgress = progress?.find(p => p.course.toString() === course._id.toString());
        return {
            ...course,
            progressPercentage: getProgressPercentage(course, courseProgress)
        }
    });

    res.json({ enrolledCourses });
}

export const playerData = async (req, res) => {
    const { courseId, lectureId } = req.params;

    const user = await User.findOne({ _id: req.user.id, "enrolledCourses": courseId })
        .populate("enrolledCourses", "title units ratings").lean();
    if (!user) throw new AppError(404, "Enrolled course not found");

    const course = user.enrolledCourses.find(course => course._id.toString() === courseId);
    if (!course) throw new AppError(404, "Course not found");

    const progress = await Progress.findOne({ user, course: course._id })

    course.units.forEach(unit => {
        unit.lectures.forEach(lecture => {
            lecture.completed = progress?.completedLectures
                ?.includes(lecture.lectureId) ?? false;
        })
    })

    const selectedLecture = course.units.flatMap(unit => unit.lectures)
        .find(lecture => lecture.lectureId === lectureId);
    if (!selectedLecture) throw new AppError(404, "Lecture not found");

    const userRating = course.ratings?.find(r => r.user?.toString() === req.user.id?.toString());
    
    res.json({
        playerData: {
            courseId: course._id,
            courseTitle: course.title,
            units: course.units,
            selectedLecture,
            progressPercentage: getProgressPercentage(course, progress),
            courseRating: userRating?.rating ?? 0
        }
    })
}

export const courseRating = async (req, res) => {
    const { courseId, rating } = req.body;
    if (!courseId) throw new AppError(400, "Please provide valid courseID");
    if (!rating || Number(rating) < 1 || Number(rating) > 5) throw new AppError(400, "Please provide valid rating");

    const course = await Course.findOne({ _id: courseId, enrolledStudents: req.user.id });
    if (!course) throw new AppError(404, "Enrolled course not found");

    course.ratings = course.ratings.filter(r => r.user?.toString() !== req.user.id.toString());
    course.ratings.push({ user: req.user.id, rating: Number(rating) });
    await course.save();

    res.json({ message: "Course rating updated" })
}

export const courseProgress = async (req, res) => {
    const { courseId, lectureId } = req.body;
    if (!courseId || !lectureId) throw new AppError(400, "Please provide courseId and lectureId");

    const course = await Course.findOne({ _id: courseId, enrolledStudents: req.user.id });
    if (!course) throw new AppError(404, "Enrolled course not found");

    const lectureExists = course.units.some(unit =>
        unit.lectures.some(lecture => lecture.lectureId === lectureId)
    );
    if (!lectureExists) throw new AppError(404, "Lecture not found");

    let progress = await Progress.findOne({ user: req.user.id, course });
    if (progress) {
        if (progress.completedLectures.includes(lectureId)) {
            throw new AppError(400, "Lecture already completed");
        }
        progress.completedLectures.push(lectureId);

    } else {
        progress = new Progress({
            user: req.user.id, course, completedLectures: [lectureId]
        });
    }

    const totalLectures = course.units.reduce((total, unit) =>
        total + unit.lectures.length, 0
    )

    progress.courseCompleted = totalLectures > 0 &&
        progress.completedLectures.length === totalLectures;

    await progress.save();

    res.json({ message: "Course progress updated" });
}

export const purchaseCourse = async (req, res) => {
    const { courseId } = req.body;
    if (!courseId) throw new AppError(400, "Please provide valid courseID");

    const course = await Course.findById(courseId);
    if (!course) throw new AppError(400, "Course data not found");

    const user = await User.findById(req.user.id);
    if (user.enrolledCourses.includes(course._id)) {
        throw new AppError(400, "Already enrolled in this course");
    }

    let pendingPurchase = await Purchase.findOne({ user, course, status: "pending" });
    if (pendingPurchase) {
        const existingSession = await stripeInstance.checkout.sessions.retrieve(pendingPurchase.paymentId);

        if (existingSession.status === "open" && existingSession.url) {
            return res.json({ message: "Pending payment found", session_url: existingSession.url });
        }
    }

    const amount = course.price;
    const newPurchase = await Purchase.create({ course, user, amount });

    const line_items = [{
        price_data: {
            currency: process.env.CURRENCY.toLowerCase(),
            product_data: {
                name: course.title
            },
            unit_amount: newPurchase.amount * 100
        },
        quantity: 1
    }]

    const session = await stripeInstance.checkout.sessions.create({
        success_url: `${process.env.CLIENT_URL}/my-enrollments`,
        cancel_url: process.env.CLIENT_URL,
        mode: "payment",
        line_items,
        metadata: { purchaseId: newPurchase._id.toString() }
    })

    newPurchase.paymentId = session.id;
    await newPurchase.save();

    res.json({ message: "Course purchased", session_url: session.url })
}

export const stripeWebhook = async (req, res) => {
    const sig = req.headers['stripe-signature'];

    let event;
    try {
        event = stripeInstance.webhooks.constructEvent(
            req.body, sig, process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    switch (event.type) {
        case 'payment_intent.succeeded': {
            const paymentIntent = event.data.object;

            const sessions = await stripeInstance.checkout.sessions.list({
                payment_intent: paymentIntent.id, limit: 1
            });

            const purchaseId = sessions.data[0]?.metadata?.purchaseId;
            const purchase = await Purchase.findById(purchaseId);
            if (!purchase) break;

            await Course.findByIdAndUpdate(purchase.course, {
                $addToSet: { enrolledStudents: purchase.user }
            })

            await User.findByIdAndUpdate(purchase.user, {
                $addToSet: { enrolledCourses: purchase.course }
            });

            purchase.status = "completed";
            await purchase.save();
            break;
        }

        case 'payment_intent.payment_failed': {
            const paymentIntent = event.data.object;
            const sessions = await stripeInstance.checkout.sessions.list({
                payment_intent: paymentIntent.id, limit:1
            });

            const purchaseId = sessions.data[0]?.metadata?.purchaseId;
            await Purchase.findByIdAndUpdate(purchaseId, { status: "failed" });
            break;
        }

        default:
            console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
}