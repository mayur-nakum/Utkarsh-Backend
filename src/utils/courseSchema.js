import z from "zod";

export const lectureSchema = z.object({
    title: z.string().min(2, "Lecture title is required"),
    duration: z.coerce
        .number({ invalid_type_error: "Duration is required" })
        .min(0, "duration cannot be negative"),
    url: z.url("Enter a valid URL"),
    isPreviewFree: z.boolean(),
});

export const unitSchema = z.object({
    name: z.string().min(1, "Unit name is required"),
    lectures: z.array(lectureSchema).min(1, "Add at least one lecture"),
});

const courseSchema = z.object({
    title: z.string().min(3, "Title must be at least 3 characters"),
    description: z.string().min(20, "Description must be at least 20 characters"),
    thumbnail: z.any()
        .refine(file => file instanceof Object, "Thumbnail is required")
        .refine(file => file.mimetype?.startsWith("image/"), "Only image files are allowed")
        .refine(file => file.size <= 2 * 1024 * 1024, "Image must be less than 2MB"),
    price: z.coerce
        .number({ invalid_type_error: "Price is required" })
        .min(0, "Price cannot be negative"),
    units: z.array(unitSchema).min(1, "Add at least one unit"),
    category: z.string().min(1, "Category is required")
})

export default courseSchema;