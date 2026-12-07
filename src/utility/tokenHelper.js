const jwt = require("jsonwebtoken");

exports.EncodeToken = (email , _id) => {
    let key = process.env.JWT_SECRET;
    let expire = process.env.JWT_EXPIRE;

    let payload = { email, _id };
    return jwt.sign(payload, key, { expiresIn: expire });
};

exports.DecodeToken = (token) => {
    try {
        let key = process.env.JWT_SECRET;
        let decoded = jwt.verify(token, key);
        return decoded;
    } catch (error) {
        return null;
    }
};