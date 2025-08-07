// strategies/Google.js
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const { User } = require('../db');
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

module.exports = new GoogleStrategy({
  clientID:     process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL:  `${BASE_URL}/auth/api/callback/google`,
  scope:        ['profile','email'],
  state:        true,
  passReqToCallback: true
}, async (req, accessToken, refreshToken, profile, done) => {
  try {
    // Are we linking?
    const linking = req.session.linkingAccount?.provider === 'google';
    console.log("Linking status:", req.session.linkingAccount);

    if (linking) {
      // --- ACCOUNT LINKING FLOW ---
      const isAccountAlredyLinked = await User.exists({
        'linkedServices.service': 'Google',
        'linkedServices.id': profile.id
      });

      if (isAccountAlredyLinked) {
        return done(new Error("This Google account is already linked to another user. Please unlink it first or contact support if you believe this is an error."), null);
      }

      const user = await User.findById(req.user._id);
      if (!user.linkedServices.some(s => s.service === 'Google')) {
        user.linkedServices.push({
          service: 'Google',
          id:      profile.id,
          username: profile.displayName,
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
    // 1) lookup by OAuth ID
    let user = await User.findOne({
      'linkedServices.service': 'Google',
      'linkedServices.id':      profile.id
    });
    if (user) return done(null, user);

    // 2) lookup by email
    const email = profile.emails?.[0]?.value;
    if (email) {
      user = await User.findOne({ 'auth.email': email });
      if (user) {
        user.linkedServices.push({
          service: 'Google',
          id:      profile.id,
          username: profile.displayName,
          email,
          profileImage: profile.photos?.[0]?.value,
        });
        await user.save();
        return done(null, user);
      }
    }

    // 3) create brand-new
    let base = (profile.displayName || `user_${profile.id}`).replace(/\s+/g,'_').toLowerCase();
    let unique = base;
    while (await User.exists({ username: unique })) {
      unique = `${base}_${Math.floor(Math.random()*100000)}`;
    }
    const newUser = new User({
      username: unique,
      auth:     { email, password: null },
      linkedServices: [{
        service: 'Google',
        id:      profile.id,
        username: profile.displayName,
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