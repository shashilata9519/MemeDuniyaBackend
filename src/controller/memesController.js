import Meme from "../model/Meme.js";
import Notification from "../model/Notification.js";
import User from "../model/User.js";
import cloudinary from "../services/cloudnary.js";



class MemeController {
    static CreatePost = async (req, res, next) => {

        try {
           
            const result = await cloudinary.uploader.upload(req.file.path, {
                folder: "memes",
                resource_type: "auto"
            });
            const tagsArray = req.body.tags
                .split(",")         // split by comma
                .map(tag => tag.trim()) // remove extra spaces
                .filter(tag => tag);
            const meme = new Meme({
                ...req.body,
                tags: tagsArray,
                fileType: req.file.mimetype.startsWith("video") ? "video" : "image",

                fileUrl: result.secure_url, // 🔗 save Cloudinary URL
                author: req.user._id
            });
            // Increment meme count
            await User.findByIdAndUpdate(req.user._id, { $inc: { memeCount: 1 } });


            await meme.save();
            const UserFollower=await User.findById(req.user._id)
            

            // ✅ Notify each follower
            if (UserFollower.followers?.length > 0) {
                // Use bulk insert for efficiency
                const notifications = UserFollower.followers.map((follower) => ({
                    user: follower._id,          // receiver
                    sender: req.user._id,        // post creator
                    type: "post",
                    entityType: "post",
                    entityId: meme._id,
                    message: `posted a new meme`,
                }));

                // Save all notifications in DB
                const createdNotifications = await Notification.insertMany(notifications);

                // Emit socket event for each follower
                createdNotifications.forEach((notif) => {
                    req.io.to(notif.user.toString()).emit("notification", notif);
                });
            }
            res.json(meme);
        } catch (err) {
            next(err)
        }

    }
    static Seed = async (req, res, next) => {
        try {
            const userIds = [
                "68a720a660d738b5c0508460",
                "68a7218c60d738b5c05084d4",
            ];

            // Some sample meme data (realistic titles + meme image URLs)
            const memeData = [
                {
                    title: "Distracted Boyfriend",
                    description: "The classic distracted boyfriend template.",
                    fileUrl: "https://upload.wikimedia.org/wikipedia/en/9/9a/Distracted_Boyfriend_meme.jpg",
                    fileType: "image",
                    tags: ["funny", "relationship", "classic"],
                },
                {
                    title: "Drake Hotline Bling",
                    description: "Drake says no / Drake says yes.",
                    fileUrl: "https://imgflip.com/s/meme/Drake-Hotline-Bling.jpg",
                    fileType: "image",
                    tags: ["drake", "funny"],
                },
                {
                    title: "Woman Yelling at Cat",
                    description: "The woman yelling and confused cat meme.",
                    fileUrl: "https://i.redd.it/5x9d2yz0j8x41.jpg",
                    fileType: "image",
                    tags: ["cat", "viral"],
                },
                {
                    title: "Change My Mind",
                    description: "Guy sitting at table with 'Change My Mind' sign.",
                    fileUrl: "https://imgflip.com/s/meme/Change-My-Mind.jpg",
                    fileType: "image",
                    tags: ["opinion", "funny"],
                },
                {
                    title: "Two Buttons",
                    description: "Man sweating trying to pick between two buttons.",
                    fileUrl: "https://imgflip.com/s/meme/Two-Buttons.jpg",
                    fileType: "image",
                    tags: ["confused", "choice"],
                },
                {
                    title: "Success Kid",
                    description: "Baby fist pump meme for success.",
                    fileUrl: "https://upload.wikimedia.org/wikipedia/en/8/8c/SuccessKid.jpg",
                    fileType: "image",
                    tags: ["success", "classic"],
                },
                {
                    title: "Grumpy Cat",
                    description: "The original Grumpy Cat meme.",
                    fileUrl: "https://upload.wikimedia.org/wikipedia/commons/5/5e/Grumpy_Cat_by_Gage_Skidmore.jpg",
                    fileType: "image",
                    tags: ["cat", "grumpy"],
                },
                {
                    title: "Expanding Brain",
                    description: "Levels of expanding brain intelligence.",
                    fileUrl: "https://imgflip.com/s/meme/Expanding-Brain.jpg",
                    fileType: "image",
                    tags: ["brain", "levels"],
                },
                {
                    title: "Is This a Pigeon?",
                    description: "Anime guy mistaking a butterfly for a pigeon.",
                    fileUrl: "https://imgflip.com/s/meme/Is-This-A-Pigeon.jpg",
                    fileType: "image",
                    tags: ["anime", "funny"],
                },
                {
                    title: "One Does Not Simply",
                    description: "Boromir from LOTR: One does not simply...",
                    fileUrl: "https://imgflip.com/s/meme/One-Does-Not-Simply.jpg",
                    fileType: "image",
                    tags: ["lotr", "classic"],
                },
            ];

            // Duplicate & randomize to reach at least 20 memes
            const dummyMemes = Array.from({ length: 20 }, (_, i) => {
                const base = memeData[i % memeData.length];
                const randomUser = userIds[Math.floor(Math.random() * userIds.length)];
                return {
                    ...base,
                    title: `${base.title} #${i + 1}`, // unique title
                    author: randomUser,
                    likes: [],
                    comments: [],
                    savedMemes: [],
                    views: Math.floor(Math.random() * 500),
                    shares: Math.floor(Math.random() * 100),
                };
            });

            const insertedMemes = await Meme.insertMany(dummyMemes);

            res.status(201).json({
                message: "✅ Dummy memes inserted successfully",
                count: insertedMemes.length,
                memes: insertedMemes,
            });
        } catch (error) {
            next(error);
        }
    }

    static AddCommentOrReply = async (req, res, next) => {
        try {
            const { memeId, type, } = req.params;
            const { text, id } = req.body;

            if (!text) return res.status(400).json({ message: "Text is required" });

            const meme = await Meme.findById(memeId);
            if (!meme) return res.status(404).json({ message: "Meme not found" });

            if (type === "comment") {
                const comment = {
                    user: req.user._id,
                    text,
                    createdAt: new Date()
                };
                meme.comments.push(comment);
            } else if (type === "reply") {
                const comment = meme.comments.id(id);
                if (!comment) return res.status(404).json({ message: "Parent comment not found" });

                const reply = {
                    user: req.user._id,
                    text,
                    createdAt: new Date()
                };
                comment.replies.push(reply);
            } else {
                return res.status(400).json({ message: "Invalid type. Use 'comment' or 'reply'" });
            }

            await meme.save();
            const populatedMeme = await Meme.findById(memeId)
                .populate("comments.user", "username avatar")
                .populate({
                    path: "comments.replies.user",
                    select: "username avatar", // populate reply user
                })
                .lean();
            return res.status(201).json({ message: `${type} added successfully`, comments: populatedMeme.comments });

        } catch (error) {
            next(error);
        }
    };
    static ToggleLike = async (req, res, next) => {
        try {
            const { memeId } = req.params;
            const { type, targetId } = req.body; // type: meme/comment/reply
            const userId = req.user._id;

            const meme = await Meme.findById(memeId).populate('author');
            if (!meme) return res.status(404).json({ message: "Meme not found" });

            let updatedTarget;

            let receiverId = null; // who will receive notification
            let entityType = type;
            let entityId = memeId;

            if (type === "meme") {
                const index = meme.likes.indexOf(userId);
                if (index > -1) meme.likes.pull(userId);
                else { meme.likes.push(userId); receiverId = meme.author._id; };
                updatedTarget = { likes: meme.likes };

            } else if (type === "comment") {
                const comment = meme.comments.id(targetId);
                if (!comment) return res.status(404).json({ message: "Comment not found" });

                const index = comment.likes.indexOf(userId);
                if (index > -1) comment.likes.pull(userId);
                else {
                    comment.likes.push(userId);


                }
                updatedTarget = { likes: comment.likes };

            } else if (type === "reply") {
                const comment = meme.comments.find(c => c.replies.id(targetId));
                if (!comment) return res.status(404).json({ message: "Reply not found" });

                const reply = comment.replies.id(targetId);
                const index = reply.likes.indexOf(userId);
                if (index > -1) reply.likes.pull(userId);
                else reply.likes.push(userId);
                updatedTarget = { likes: reply.likes };
            }

            await meme.save();

            // ✅ Only create notification if someone liked (not unliked)
            if (receiverId && String(receiverId) !== String(userId)) {
                const newNotification = new Notification({
                    user: receiverId,          // receiver
                    sender: userId,            // who liked
                    type: "like",
                    entityType,
                    entityId,
                    message: `liked your ${entityType}`,
                });


                await newNotification.save();

                // 🔔 Send real-time notification using socket
                req.io.to(receiverId.toString()).emit("notification", newNotification);


            }

            res.json({ message: "Like toggled", ...updatedTarget });
        } catch (error) {
            next(error);
        }
    };
    static savedToggle = async (req, res, next) => {
        try {
            const userId = req.user._id; // who is saving
            const { memeId } = req.params;

            // ✅ Check if meme exists + populate author
            const meme = await Meme.findById(memeId).populate("author");
            if (!meme) return res.status(404).json({ message: "Meme not found" });

            const alreadySaved = meme.savedMemes.includes(userId);

            if (alreadySaved) {
                // ❌ If already saved -> unsave
                meme.savedMemes.pull(userId);
                await meme.save();

                return res.json({ message: "Meme unsaved", saved: meme.savedMemes });
            } else {
                // ✅ Save meme
                meme.savedMemes.push(userId);
                await meme.save();

                // 🔔 Create notification only if user is not the author
                if (String(meme.author._id) !== String(userId)) {
                    const newNotification = new Notification({
                        user: meme.author._id, // receiver
                        sender: userId,        // who saved
                        type: "saved",
                        entityType: "meme",
                        entityId: memeId,
                        message: ` saved your meme`, // include sender name
                    });
                    console.log(newNotification)
                    await newNotification.save();

                    // 🚀 Send real-time notification
                    req.io.to(meme.author._id.toString()).emit("notification", newNotification);

                }

                return res.json({ message: "Meme saved", saved: meme.savedMemes });
            }
        } catch (error) {
            next(error);
        }
    };



    static GetMemes = async (req, res, next) => {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const skip = (page - 1) * limit;

            // ✅ Filters
            const filters = {};

            if (req.query.author) {
                filters.author = req.query.author; // filter by author ID
            }

            // ✅ Search keyword
            if (req.query.search) {
                const keyword = req.query.search;
                filters.$or = [
                    { title: { $regex: keyword, $options: 'i' } },
                    { description: { $regex: keyword, $options: 'i' } },
                    { tags: { $regex: keyword, $options: 'i' } }
                ];
            }

            // ✅ Count total after applying filter/search
            const total = await Meme.countDocuments(filters);

            // ✅ Fetch memes with filters + search
            const memes = await Meme.find(filters)
                .sort({ createdAt: -1 }) // newest first
                .skip(skip)
                .limit(limit)
                .populate("author", "username avatar followers") // populate author info
                .populate({
                    path: "comments.user",
                    select: "username avatar", // only these fields from User model
                })
                .populate({
                    path: "comments.replies.user",
                    select: "username avatar", // populate reply user
                });

            const totalPages = Math.ceil(total / limit);
            let users = []

            if (req.query.search) {

                users = await User.find({
                    username: { $regex: req.query.search, $options: "i" }
                }).select("username avatar followers bio");
            }


            res.json({
                memes,
                users,
                total,
                page,
                totalPages
            });
        } catch (err) {
            next(err);
        }
    };

    static GetMemeById = async (req, res, next) => {
        try {
            const meme = await Meme.findById(req.params.id)
                .populate("author", "username avatar followers") // populate author info
                .populate({
                    path: "comments.user",
                    select: "username avatar", // only these fields from User model
                })
                .populate({
                    path: "comments.replies.user",
                    select: "username avatar", // populate reply user
                });
            if (!meme) return res.status(404).json({ message: "Meme not found" });
            res.status(200).json(meme);
        } catch (err) {
            next(err);
        }
    };

    static getMemesByUser = async (req, res) => {

        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const skip = (page - 1) * limit;

            const total = await Meme.countDocuments({ author: req.user._id })

            const memes = await Meme.find({ author: req.user._id })
                .sort({ createdAt: -1 }) // latest first
                .skip(skip)
                .limit(limit)
                .populate("author", "username avatar"); // show username + avatar

            const totalPages = Math.ceil(total / limit);


            res.status(200).json({
                success: true, memes, total,
                page,
                totalPages
            });
        } catch (error) {
            next(error)
        }
    };
    // static async searchMemes(req, res, next) {
    //     try {
    //         const { keyword } = req.query; // single keyword
    //         const filter = {};

    //         if (keyword) {
    //             filter.$or = [
    //                 { title: { $regex: keyword, $options: "i" } },
    //                 { description: { $regex: keyword, $options: "i" } },
    //                 { tags: { $regex: keyword, $options: "i" } }
    //             ];
    //         }

    //         const memes = await Meme.find(filter)
    //             .sort({ createdAt: -1 })
    //             .limit(50);

    //         res.json({ success: true, memes });
    //     } catch (err) {
    //         next(err);
    //     }
    // }
    static getLikedMemesByUser = async (req, res, next) => {
        try {
            const userId = req.user._id;
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const skip = (page - 1) * limit;

            const total = await Meme.countDocuments({ likes: userId })
            const memes = await Meme.find({ likes: userId })
                .sort({ createdAt: -1 })// latest first
                .skip(skip)
                .limit(limit)
                .populate("author", "username avatar");// populate meme author

            const totalPages = Math.ceil(total / limit);

            res.status(200).json({ success: true, memes, total, page, totalPages });
        } catch (error) {
            next(error);
        }
    };
    static getSavedMemesByUser = async (req, res, next) => {
        try {
            const userId = req.user._id;
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const skip = (page - 1) * limit;

            const total = await Meme.countDocuments({ savedMemes: userId })
            const memes = await Meme.find({ savedMemes: userId })
                .sort({ createdAt: -1 })// latest first
                .skip(skip)
                .limit(limit)
                .populate("author", "username avatar");// populate meme author

            const totalPages = Math.ceil(total / limit);

            res.status(200).json({ success: true, memes, total, page, totalPages });
        } catch (error) {
            next(error);
        }
    };


    static GetTrendingMemes = async (req, res, next) => {
        try {
            const limit = parseInt(req.query.limit) || 10;

            // Only fetch memes with at least 1 like
            const trendingMemes = await Meme.find({
                likes: { $exists: true, $not: { $size: 0 } }, // ensures likes array is not empty
            })
                .sort({ views: -1, shares: -1, createdAt: -1 }) // you can add -likes.length sorting too
                .limit(limit)
                .populate("author", "username avatar followers")
                .populate({
                    path: "comments.user",
                    select: "username avatar",
                });

            res.json({
                memes: trendingMemes,
                total: trendingMemes.length,
            });
        } catch (error) {
            next(error);
        }
    };

    static UpdateMeme = async (req, res, next) => {
        try {
            const meme = await Meme.findById(req.params.id);
            if (!meme) return res.status(404).json({ message: "Meme not found" });

            // Update title, description, tags if provided
            if (req.body.title) meme.title = req.body.title;
            if (req.body.description) meme.description = req.body.description;
            if (req.body.tags) {
                meme.tags = req.body.tags.split(",").map(tag => tag.trim());
            }

            // Update image if new file uploaded
            if (req.file) {
                const result = await cloudinary.uploader.upload(req.file.path, {
                    folder: "memes",
                });
                meme.image = result.secure_url;
            }

            await meme.save();
            res.status(200).json(meme);

        } catch (err) {
            next(err);
        }
    };
    // DELETE all memes
    static DeleteAllMemes = async (req, res, next) => {
        try {
            await Meme.deleteMany();
            res.status(200).json({ message: "All memes deleted successfully" });
        } catch (err) {
            next(err);
        }
    };

    // DELETE meme by ID
    static DeleteMemeById = async (req, res, next) => {
        try {
            const meme = await Meme.findByIdAndDelete(req.params.id);
            if (!meme) return res.status(404).json({ message: "Meme not found" });
            res.status(200).json({ message: "Meme deleted successfully" });
        } catch (err) {
            next(err);
        }
    };

    // static toggleLike = async (req, res) => {
    //     try {
    //         const { memeId } = req.params;
    //         const userId = req.user?._id; // ✅ safer

    //         if (!userId) {
    //             return res.status(401).json({ success: false, message: "Unauthorized - user missing" });
    //         }

    //         const meme = await Meme.findById(memeId);
    //         if (!meme) {
    //             return res.status(404).json({ success: false, message: "Meme not found" });
    //         }

    //         // Ensure likes is an array
    //         if (!Array.isArray(meme.likes)) {
    //             meme.likes = [];
    //         }

    //         if (meme.likes.includes(userId)) {
    //             meme.likes.pull(userId);
    //             await meme.save();
    //             return res.status(200).json({ success: true, message: "Unliked", likes: meme.likes });
    //         }

    //         meme.likes.push(userId);
    //         await meme.save();
    //         res.status(200).json({ success: true, message: "Liked", likes: meme.likes });
    //     } catch (error) {
    //         res.status(500).json({ success: false, message: error.message });
    //     }
    // };

}


export default MemeController