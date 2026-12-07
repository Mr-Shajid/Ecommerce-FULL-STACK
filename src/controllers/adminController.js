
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
};

// get admin

exports.admin = async (req, res) => {
    try {
        let email = req.headers.email;

        let matchStage = {
            $match: { email },
        };
        let project = {
            $project: {
                password: 0,
            },
        };

        let data = await adminModel.aggregate([matchStage, project]);

        res.status(200).json({
            success: true,
            data: data[0],
        });

        console.log(data);
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
        })
    }
}

//admin verify

exports.adminVerify = async (req, res) => {
    try {
        res.status(200).json({success: true});
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
}

//admin logout

exports.adminLogout = async (req, res) => {
    try {
        res.clearCookie("a_token");
        res.status(200).json({success: true, message: "Logout successful"});
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
}


//admin update
exports.adminUpdate = async (req, res) => {
    try {
        const { email, password } = req.body;
        const _id = req.headers._id;

        let updatedData = { email };

        let user = await adminModel.findOne({ email, _id });
        if(!user){
            return res.status(404).json({
                success: false,
                message: "invalid email",
            });
        }
        if(password) {
            const hashedPassword = await bcrypt.hash(password, 10);
            updatedData.password = hashedPassword;
        }
        
        //update user
        const updatedUser = await adminModel.findByIdAndUpdate(_id, updatedData, {new:true,});

        let token = EncodeToken(updatedUser?.email, updatedUser?._id.toString());
        //set cookie
        res.cookie("a_token",token,options);

        res.status(200).json({
            success: true,
            message: "admin updated sucessfully",
            user: {
                email: updatedUser.email,
            },
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
}