const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        // This pulls your database link straight from the secret vault (.env file)!
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB Atlas Connected Heavily! 🚀");
    } catch (error) {
        console.log("Database connection error ❌:", error);
        process.exit(1); // Shuts down the app safely if the database connection fails
    }
};

module.exports = connectDB;
