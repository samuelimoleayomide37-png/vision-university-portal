const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    matricNumber: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    department: {
        type: String,
        default: 'Not Defined'
    },
    level: {
        type: Number,
        default: 100
    },
    isFirstLogin: {
        type: Boolean,
        default: false
    }
}, { 
    timestamps: true,
    strict: false // Allows fields to save smoothly even if types shift slightly
});

module.exports = mongoose.model('Student', studentSchema);
