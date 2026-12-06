import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS
    }
})

const sendMail = async (to, subject, html) => {
    const result = await transporter.sendMail({
        from: process.env.GMAIL_USER,
        to,
        subject,
        html
    })

    return result
}

export default sendMail;
