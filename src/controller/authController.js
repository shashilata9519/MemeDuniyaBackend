import User from "../model/User.js";
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import cloudinary from "../services/cloudnary.js";

class AuthController {
    static Signup = async (req, res, next) => {
        try {
            const { email, password, username, bio, avatar } = req.body;

            // check if user exists
            const existingUser = await User.findOne({ email });
            if (existingUser) return res.status(400).json({ message: "Email already exists" });


            const hashedPassword = await bcrypt.hash(password, 10);

            const newUser = new User({
                email,
                password: hashedPassword,
                username,
                bio,
                avatar,
            });

            const newUSer = await newUser.save();
            // generate JWT
            const token = jwt.sign({ id: newUSer._id }, process.env.JWT_SECRET || "dummy_secret", {
                expiresIn: "7d",
            });


            res.json({
                message: "Login successful",
                token,
                user: {
                    _id: newUSer._id,
                    email: newUSer.email,
                    username: newUSer.username,
                    bio: newUSer.bio,
                    avatar: newUSer.avatar,
                    followers: newUSer.followers,
                    following: newUSer.following,
                    joined: newUSer.joined,
                },
            });
        } catch (error) {
            next(error)

        }

    }

    static Login = async (req, res, next) => {
        try {
            const { email, password } = req.body;

            const user = await User.findOne({ email });
            if (!user) return res.status(404).json({ message: "User not found" });

            const isPasswordValid = await bcrypt.compare(password, user.password);
            if (!isPasswordValid) return res.status(400).json({ message: "Invalid password" });

            // generate JWT
            const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || "dummy_secret", {
                expiresIn: "7d",
            });


            res.json({
                message: "Login successful",
                token,
                user: {
                    _id: user._id,
                    email: user.email,
                    username: user.username,
                    bio: user.bio,
                    avatar: user.avatar,
                    followers: user.followers,
                    following: user.following,
                    joined: user.joined,
                },
            });
        } catch (error) {

            next(error)
        }
    }
    static UpdateProfile = async (req, res, next) => {
        try {
            const updates = { ...req.body }; // { username, bio, ... }
            console.log(req.file)
            // ✅ If avatar is uploaded (multer middleware), upload to Cloudinary
            if (req.file) {
                console.log(req.file)
                const result = await cloudinary.uploader.upload(req.file.path, {
                    folder: "avatars",

                });
                updates.avatar = result.secure_url; // save Cloudinary URL
            }
            const user = await User.findByIdAndUpdate(
                req.user.id, // req.user from JWT middleware
                { $set: updates }, // only update passed fields
                { new: true, runValidators: true }
            ).select("-password");

            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }

            res.json({
                message: "Profile updated successfully",
                user,
            });
        } catch (error) {
            next(error)
        }
    }


}

export default AuthController