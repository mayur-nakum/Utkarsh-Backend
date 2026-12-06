import z from "zod";

const validation = (schema) => (req, res, next) => {
    if(typeof req.body.units === "string") 
        req.body.units = JSON.parse(req.body.units);

    const { error } = schema.safeParse({...req.body, thumbnail: req.file});

    if (error) {
        return res.status(400).json({
            message: "Please provide valid input",
            errors: z.flattenError(error).fieldErrors
        })
    }
    next();
}

export default validation;