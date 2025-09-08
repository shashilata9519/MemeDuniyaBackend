// controllers/userController.js

import Meme from "../model/Meme.js";
import User from "../model/User.js";

class UserController {
    static getProfile = async (req, res, next) => {
        try {


            // find user by id, hide password
            const user = await User.findById(req.params.id).select("-password")

            if (!user) {
                return res.status(404).json({ success: false, message: "User not found" });
            }

            res.status(200).json({ success: true, user });
        } catch (error) {
            next(error)
        }
    };

    
    static toggleFollow = async (req, res, next) => {
        try {
            const { userId } = req.params; // user to follow/unfollow
            const loggedInUserId = req.user._id;

            if (userId === String(loggedInUserId)) {
                return res.status(400).json({ success: false, message: "You cannot follow yourself" });
            }

            const targetUser = await User.findById(userId);
            const loggedInUser = await User.findById(loggedInUserId);

            if (!targetUser) return res.status(404).json({ success: false, message: "User not found" });

            // Already following → unfollow
            if (targetUser.followers.includes(loggedInUserId)) {
                targetUser.followers.pull(loggedInUserId);
                loggedInUser.following.pull(userId);
                await targetUser.save();
                await loggedInUser.save();
                return res.status(200).json({ success: true, message: "Unfollowed", followers: targetUser?.followers, following: loggedInUser?.following });
            }

            // Else follow
            targetUser.followers.push(loggedInUserId);
            loggedInUser.following.push(userId);
            await targetUser.save();
            await loggedInUser.save();

            // console.log(targetUser,loggedInUser)

            res.status(200).json({ success: true, message: "Followed", followers: targetUser?.followers, following: loggedInUser?.following });
        } catch (error) {
            next(error)
        }
    };

    static getFollowerDetail = async (req, res, next) => {
        try {
            const { userId } = req.params;

            // Find user and populate followers and following
            const user = await User.findById(userId)
                .populate('followers', '_id username avatar bio email followers following') // Only select necessary fields
                .populate('following', '_id username avatar bio email followers following');

            if (!user) {
                return res.status(404).json({ success: false, message: 'User not found' });
            }

            return res.status(200).json({
                success: true,
                followers: user.followers,
                following: user.following
            });

        } catch (error) {
            next(error)
        }
    }

    static deleteUserById = async (req, res, next) => {
        try {
            const { id } = req.params;

            const user = await User.findById(id);
            if (!user) {
                return res.status(404).json({ success: false, message: "User not found" });
            }

            // 1️⃣ Delete all memes created by this user
            await Meme.deleteMany({ author: id });

            // 2️⃣ Remove likes from other memes
            await Meme.updateMany(
                { likes: id },
                { $pull: { likes: id } }
            );

            // 3️⃣ Delete the user itself
            await User.findByIdAndDelete(id);

            return res.status(200).json({
                success: true,
                message: "User, their posts, and likes deleted successfully"
            });
        } catch (error) {
            next(error);
        }
    };
}

export default UserController;
