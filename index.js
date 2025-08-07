require("dotenv").config(); 
const express = require("express");
const expressSession = require("express-session");
const MongoStore = require("connect-mongo");
const passport = require("passport");
const { User } = require("./src/db");

const app = express();

const sessionStore = MongoStore.create({
    mongoUrl: process.env.MONGO_URI,
    collectionName: "sessions_codebuddy",
    ttl: 14 * 24 * 60 * 60, // 14 days
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("./src/media"));
app.set("view engine", "ejs");
app.set("views", "./src/views");
app.use(expressSession({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
        maxAge: 14 * 24 * 60 * 60 * 1000, // 14 days
        secure: process.env.NODE_ENV === "production", // Use secure cookies in production
        httpOnly: true, // Prevents client-side JavaScript from accessing the cookie
    },
}));
app.use(passport.authenticate("session", { session: true }));


passport.serializeUser((user, done) => {
    done(null, user._id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (err) {
        done(err);
    }
});


//routing
app.use("/auth", require("./src/routers/auth"));
app.use("/api", require("./src/routers/api"));

app.get("/profile/:username", async (req, res) => {
    const user = await User.findOne({ "username": req.params.username})

    res.render("profile", {
        user: {
            id: user.id,
            techStack: user.techStack,
            username: user.username,
            avatar: user.profileImage,
            bio: user.bio,
            linkedServices: user.linkedServices
        }
    })
});



app.listen(process.env.PORT || 3000, () => {
    console.log(`Server is running on port ${process.env.PORT || 3000}`);
});