const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
    matricNumber: {
        type: String,
        required: true
    },
    course: { 
        type: String, 
        required: true 
    },
    score: { 
        type: Number, 
        required: true 
    },
    grade: { 
        type: String, 
        required: true 
    }
});

module.exports = mongoose.model('Result', resultSchema);
