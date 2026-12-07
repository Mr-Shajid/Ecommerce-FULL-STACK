const userModel = require("../models/userModel");
const bcrypt = require('bcrypt');
const { EncodeToken } = require("../utility/tokenHelper")

let options = {
    maxAge: process.env.COOKIE_EXPIRE,
    httpOnly: false,
    sameSite: "none",
    secure: true,
}

//create user 
exports.register = async(req,res)=> {
    try {
        
    const { email, password } = req.body;
    //find the existing user
        let ifUser = await userModel.find({email});
        if(ifUser.length > 0) { 
            res.status(409).json({
            success: false,
            message: "email already registerd",
        });
    }

    // create and save new user

    let user = await userModel.create({ email, password });

    res.status(200).json({
        success: true,
        message: "user created successfully",
    });
    } catch(error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong",
        });
    }
};

//user login
exports.login = async(req,res) => {
    try {
        const {email,password} = req.body;

        // check if user exists
        let user = await userModel.findOne({ email });
        if(!user) {
            return res.status(404).json({
                success: false,
                message: "user not registerd",
            });
        }

        //compare password
        const isMatch = await bcrypt.compare(password,user.password);
        if(!isMatch) {
            return res.status().json({
                success: false,
                message: "invalid email or password",
            })
        }
        if(isMatch){
            let token = EncodeToken(user.email, user._id);

            //set cookie
            res.cookie("u_token",token, options);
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


    } catch(error) {
        res.status(500).json({
            success: false,
            error:error.toString(),
            message: "something went wrong",
        })
    }
};

//get user
exports.user = async(req,res) => {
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

        let data = await userModel.aggregate([matchStage, project]);

        res.status(200).json({
            success: true,
            data: data[0],
        });

        console.log(data);

    } catch(error) {
        return res.status(500).json({
            success: false,
            error: error.toString(),
            message: "something went wrong",
        })
    }
};

//verify user
exports.userVerify = async (req, res) => {
    try {
        res.status(200).json({success: true});
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
};

//user logout
exports.userLogout = async (req,res) => {
    try {
        res.clearCookie("u_token");
        return res.status(200).json({success: true, message: "logout successful"});
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.toString(),
            message: "Something went wrong",
    });
    }
};

//user update
exports.userUpdate = async(req,res)=> {
    try {
        let email = req.headers.email;
        const _id = req.headers._id;

        const {
            password, cus_add, cus_city, cus_country, cus_fax, cus_name,
            cus_phone, cus_postcode, cus_state, ship_add, ship_city,
            ship_country, ship_name, ship_phone, ship_postcode, ship_state,
        } = req.body

        let updatedData= {
            email, password, cus_add, cus_city, cus_country, cus_fax, cus_name,
            cus_phone, cus_postcode, cus_state, ship_add, ship_city,
            ship_country, ship_name, ship_phone, ship_postcode, ship_state,
        }

        const user = await userModel.findOne({email, _id});
        if(!user)
        {
            return res.status(404).json({success: false, message: "invalid mail"});
        }

        if(password){
            const hashedPassword = await bcrypt.hash(password,10);
            updatedData.password = hashedPassword;
        }

        const isMatch = await bcrypt.compare(password, updatedData.password);

        if(!isMatch) {
            return res.status(200).json({
                success: false,
                message: "invalid email or password"
            })
        }
        if(isMatch){
            //update user
            const user = await userModel.findByIdAndUpdate(_id, updatedData,{new:true});

            let token = EncodeToken(user?.email, user?._id.toString());

            //set cookie
            res.cookie("u_token",token, options);
            return res.status(200).json({
                success: true,
                message: "update data successful",
                user: {
                    id: user._id,
                    email: user.email,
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