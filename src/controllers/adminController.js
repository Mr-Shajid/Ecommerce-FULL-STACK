
const adminModel = require('../models/adminModel');
const bcrypt = require('bcrypt');
const { EncodeToken } = require("../utility/tokenHelper")

let options = {
    maxAge: process.env.COOKIE_EXPIRE,
    httpOnly: false,
    sameSite: "none",
    secure: true,
}

//create admin

exports.register = async (req, res) => {
    try {
        const { email, password } = req.body;

        await adminModel.create({ email, password });

        res.status(200).json({
            success: true,
            message: "Admin created successfully",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
        });
    }
};


// admin login

exports.login = async (req,res) => {
    try {
        const { email, password } = req.body;

        const user = await adminModel.findOne({ email });
        if(!user) {
            return res.status(404).json({
                success: false,
                message: "invalid email or password",
            });
        }
        // compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if(!isMatch) {
            return res.status(404).json({
                success: false,
                message: "invalid email or password",
            });
        }
        if(isMatch) {
            let token = EncodeToken(user.email, user._id);

            //set cookie

            res.cookie("a_token", token, options);


            return res.status(200).json({
                success: true,
                message: "Login successful",
                user: {
                    email: user.email,
                    _id: user._id,
                },
                token: token,
            });
        }

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
        });
    }
}