import mongoose from "mongoose";
import dns from "dns";

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URL)
        console.log("Connected to DB.")
    } catch (err) {
        console.log("Failed to connect DB.")
    }
}

export default connectDB;