const express = require('express');

const app = new express();
const rateLimit= require('express-rate-limit');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotENV = require('dotenv');
const mongoose = require('mongoose');
const router = require('./src/routes/api.js');



dotENV.config();

// MongoDB connection
let URL = process.env.MONGODB_URL ;
let option = {
    user: process.env.DB_USER,
    pass: process.env.DB_PASS,
    autoIndex: true,
    serverSelectionTimeoutMS: 5000,
}

mongoose.connect(URL, option).then((res) => {
    console.log("Database Connected");
}).catch((err) => {
    console.log("err");
});

mongoose.set('strictQuery', false);

// Middlewares

app.use(cookieParser());
app.use(cors({
    origin: ["http://localhost: 5173", "http://localhost: 3001"],
    credentials: true,
}));

app.use(helmet.contentSecurityPolicy({
    useDefaults: true,
    directives: {
        "img-src": ["'self'", "https: data:"],
    },
}));

app.use(mongoSanitize());
app.use(hpp());

app.use(express.json( { limit: '50mb' } ));
app.use(express.urlencoded({ limit: '50mb' }));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 3000, // Limit each IP to 3000 requests per `window` (here, per 15 minutes)
});

app.use(limiter);

app.use('/api/v1', router);
app.use('/api/v1/get-file', express.static('uploads'));


//serve frontend
// app.use( "/super-admin", 
//     express.static(path.join(__dirname, "client","super-admin", "dist"), {
//         index: false, // PREVENT REDIRECT 301
//     })
// )

// app.get( "/super-admin/*", (req, res) => {
//     res.sendFile(path.resolve(__dirname, "client", "super-admin", "dist", "index.html"));
// });


// app.use(express.static(path.join(__dirname, "client", "ecommerce", "dist")));
// app.get("*", (req, res) => {
//     res.sendFile(path.resolve(__dirname, "client", "ecommerce", "dist", "index.html"));
// });



module.exports = app;