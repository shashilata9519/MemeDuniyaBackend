import jwt from 'jsonwebtoken'
import User from '../model/User.js'

class GlobalMiddleware {

    // static validate = (schema, property = 'body') => {
    //     return (req, res, next) => {
    //         const { error } = schema.validate(req[property], { abortEarly: false })
    //         if (error) {
    //             return res.status(400).json({
    //                 status: 'error',
    //                 message: 'Validation failed',
    //                 details: error.details.map(d => d.message.replace(/"/g, ''))
    //             });
    //         }
    //         next()
    //     }
    // }
    // static AuthorizeRole = (roles = []) => {
    //     return (req, res, next) => {
    //         if (!roles.includes(req.user.role)) {
    //             return res.status(400).json({ message: 'Access Denied' });
    //         }
    //         next()
    //     }

    // }
    static Authenticate = async (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;

            if (!authHeader || !authHeader.startsWith("Bearer ")) {
                return res.status(400).json({ message: "No Token Provided" });
            }

            // ✅ Extract only the token part
            const token = authHeader.split(" ")[1];

            // ✅ Verify
            const decoded = jwt.verify(token, process.env.JWT_SECRET || "dummy_secret");

            // ✅ Attach user
            req.user = await User.findById(decoded.id).select("-password");

            if (!req.user) {
                return res.status(400).json({ message: "User not found" });
            }

            next();

        } catch (error) {
            next(error)
        }
    }
}

export default GlobalMiddleware