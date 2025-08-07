// strategies/Github.js
const GitHubStrategy = require('passport-github2').Strategy;
const { User } = require('../db');
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

module.exports = new GitHubStrategy({
  clientID:     process.env.GITHUB_CLIENT_ID,
  clientSecret: process.env.GITHUB_CLIENT_SECRET,
  callbackURL:  `${BASE_URL}/auth/api/callback/github`,
  passReqToCallback: true
}, async (req, accessToken, refreshToken, profile, done) => {
  try {
    // Are we linking?
    const linking = req.session.linkingAccount?.provider === 'github';
    console.log("Linking status:", req.session.linkingAccount);

    if (linking) {
      // --- ACCOUNT LINKING FLOW ---
      const isAccountAlredyLinked = await User.exists({
        'linkedServices.service': 'GitHub',
        'linkedServices.id': profile.id
      });

      if (isAccountAlredyLinked) {
        return done(new Error("This Discord account is already linked to another user. Please unlink it first or contact support if you believe this is an error."), null);
      }

      const user = await User.findById(req.user._id);

      if (!user.linkedServices.some(s => s.service === 'GitHub')) {
        user.linkedServices.push({
          service: 'GitHub',
          id:      profile.id,
          username: profile.username,
          email:   profile.emails?.[0]?.value,
          profileImage: profile.photos?.[0]?.value,
        });
        await user.save();
      }
      delete req.session.linkingAccount;
      await new Promise(r => req.session.save(r));
      return done(null, user);
    }

    // --- NORMAL LOGIN/SIGNUP FLOW ---
    let user = await User.findOne({
      'linkedServices.service': 'GitHub',
      'linkedServices.id':      profile.id
    });
    if (user) return done(null, user);

    const email = profile.emails?.[0]?.value;
    if (email) {
      user = await User.findOne({ 'auth.email': email });
      if (user) {
        user.linkedServices.push({
          service: 'GitHub',
          id:      profile.id,
          username: profile.username,
          email,
          profileImage: profile.photos?.[0]?.value,
        });
        await user.save();
        return done(null, user);
      }
    }

    let base = (profile.username || `github_${profile.id}`).toLowerCase();
    let unique = base;
    while (await User.exists({ username: unique })) {
      unique = `${base}_${Math.floor(Math.random()*100000)}`;
    }
    const newUser = new User({
      username: unique,
      auth:     { email, password: null },
      linkedServices: [{
        service: 'GitHub',
        id:      profile.id,
        username: profile.username,
        email,
        profileImage: profile.photos?.[0]?.value,
      }],
      profileImage: profile.photos?.[0]?.value,
      techStack: []
    });
    await newUser.save();
    return done(null, newUser);
  }
  catch(err) {
    return done(err);
  }
});
