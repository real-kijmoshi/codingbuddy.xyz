const express = require("express");
const passport = require("passport");
const crypto = require("crypto");

const googleStrategy = require("../Strategies/Google"); // Adjust the path as necessary
const githubStrategy = require("../Strategies/Github"); // Adjust the path as necessary
const discordStrategy = require("../Strategies/Discord"); // Adjust the path as necessary
const { User, TechNode } = require("../db");

const router = express.Router();

const codes = new Map(); // Store codes for unlinking double checks

passport.use("google", googleStrategy); // Use the Google strategy
passport.use("github", githubStrategy); // Use the GitHub strategy
passport.use("discord", discordStrategy); // Use the Discord strategy

// Serialize user into session (if using sessions)
passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((user, done) => {
  done(null, user);
});

// Render login page
router.get("/login", (req, res) => {
  res.render("auth", { type: "login" });
});

router.get("/account", async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.redirect("/auth/login");
  }
  res.render("account", { user: await User.findById(req.user._id) });
});

const scope = {
    "google": ["profile", "email"],
    "github": ["user:email"],
    "discord": ["identify", "email"]
}

// Trigger 3rd-party login
router.get("/login/3rd-party/:provider", (req, res, next) => {
    const provider = req.params.provider;
    if (!Object.keys(scope).includes(provider)) {
        return res.status(400).send("Unsupported provider");
    }

    passport.authenticate(provider, {
        scope: scope[provider] || [],
        state: true // Enable state parameter for CSRF protection
    })(req, res, next);
});

// routes/auth.js
router.get("/link/3rd-party/:provider", (req, res, next) => {
  const provider = req.params.provider;
  if (!scope[provider]) {
    return res.status(400).send("Unsupported provider");
  }

  // store the fact that we're linking in the session
  req.session.linkingAccount = { provider };
  req.session.save(err => {
    if (err) {
      console.error("Session save error:", err);
      return res.status(500).send("Session error");
    }

    // Kick off the "authorization" flow (preserves req.user)
    passport.authorize(provider, {
      scope:       scope[provider],
      state:       true,
      session:     true
    })(req, res, next);
  });
});


// Callback for 3rd-party login
router.get("/api/callback/:provider", (req, res, next) => {
    const provider = req.params.provider;
    const isLinking = req.session.linkingAccount?.provider === provider;

    if (!Object.keys(scope).includes(provider)) {
        return res.status(400).send("Unsupported provider");
    }

    // Use the appropriate strategy based on the provider
    passport.authenticate(provider, {
        failureRedirect: isLinking ? "/auth/account" : "/auth/login",
        successRedirect: "/auth/account",
        session: true // Ensure session is used
    })(req, res, next);
});

router.get("/logout", (req, res) => {
    req.logout(err => {
        if (err) {
            console.error("Logout error:", err);
            return res.status(500).send("Logout error");
        }
        res.redirect("/auth/login");
    });
});

    
// passport.authenticate("google", {
//   scope: ["profile", "email"], // Include email to access it
//   state: true
// }));

// // Google OAuth callback
// router.get("/api/callback/google",
//   passport.authenticate("google", {
//     failureRedirect: "/auth/login",
//     successRedirect: "/auth/account", // Redirect after successful login
//   })
// );



/*
============ Account management routes =============
- adding/removing tech stacks
- chaning bio
- other boring stuff
*/

router.post("/account/update", async (req, res) => {
    if (!req.isAuthenticated()) {
        return res.status(401).send("Unauthorized");
    }

    const { bio, techStack } = req.body;
    console.log(techStack)
    const newTechStack = await Promise.all(
        (techStack || req.user.techStack || []).map(t => TechNode.findOne({ name: t }))
    );
    
    console.log("Updating user:", req.user._id, "Bio:", bio || req.user.bio, "Tech Stack:", newTechStack);
    await User.findByIdAndUpdate(req.user._id, {
        bio: bio || req.user.bio,
        techStack: newTechStack
    });

    res.status(200).json({
        success: true,
        message: "Account updated successfully",
    });
});

router.get("/unlink/:provider", async (req, res) => {
    const code = crypto.randomBytes(16).toString("hex");
    codes.set(req.user._id.toString() + req.params.provider, code);
    setTimeout(() => {
        codes.delete(code); // Clean up after 5 minutes
    }, 5 * 60 * 1000); // 5 minutes

    console.log(`Unlinking ${req.params.provider} for user ${req.user._id}. Code: ${code}`);

    res.render("unlink", {
        provider: req.params.provider,
        code: code,
        user: req.user
    });
});

router.post("/unlink/:provider", async (req, res) => {
    const { code } = req.body;
    const key = req.user._id.toString() + req.params.provider;

    if (codes.get(key) !== code) {
        return res.status(400).json({ error: "Invalid or expired code" });
    }

    codes.delete(key); // Remove the code after use

    const provider = req.params.provider.charAt(0).toUpperCase() + req.params.provider.slice(1);
    await User.updateOne(
        { _id: req.user._id },
        { $pull: { linkedServices: { service: provider } } }
    );

    res.redirect("/auth/account");
});




module.exports = router;