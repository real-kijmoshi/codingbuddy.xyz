// strategies/Discord.js
const { Strategy: DiscordStrategy } = require('passport-discord');
const { User } = require('../db');
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

module.exports = new DiscordStrategy({
  clientID:     process.env.DISCORD_CLIENT_ID,
  clientSecret: process.env.DISCORD_CLIENT_SECRET,
  callbackURL:  `${BASE_URL}/auth/api/callback/discord`,
  scope:        ['identify','email'],
  state:        true,
  passReqToCallback: true
}, async (req, accessToken, refreshToken, profile, done) => {
  try {
    // Are we in “linking” mode?
    const linking = req.session.linkingAccount?.provider === 'discord';

    if (linking && req.user) {
      // --- ACCOUNT LINKING FLOW ---
      const isAccountAlredyLinked = await User.exists({
        'linkedServices.service': 'Discord',
        'linkedServices.id': profile.id
      });

      if (isAccountAlredyLinked) {
        return done(new Error("This Discord account is already linked to another user. Please unlink it first or contact support if you believe this is an error."), null);
      }

      const user = await User.findById(req.user._id);
      if (!user.linkedServices.some(s => s.service === 'Discord')) {
        user.linkedServices.push({
          service: 'Discord',
          id:      profile.id,
          username: profile.username,
          email:   profile.email,
          profileImage: profile.avatar,
        });
        await user.save();
      }
      // clean up flag
      delete req.session.linkingAccount;
      await new Promise(r => req.session.save(r));
      return done(null, user);
    }

    // --- NORMAL LOGIN/SIGNUP FLOW ---
    // 1) find by Discord ID
    let user = await User.findOne({
      'linkedServices.service': 'Discord',
      'linkedServices.id':      profile.id
    });
    if (user) return done(null, user);

    // 2) find by email
    const email = profile.email;
    if (email) {
      user = await User.findOne({ 'auth.email': email });
      if (user) {
        user.linkedServices.push({
          service: 'Discord',
          id:      profile.id,
          username: profile.username,
          email,
          profileImage: profile.avatar,
        });
        await user.save();
        return done(null, user);
      }
    }

    // 3) brand-new user
    let unique = (profile.username || `discord_${profile.id}`).toLowerCase();
    while (await User.exists({ username: unique })) {
      unique = `${unique}_${Math.floor(Math.random() * 100000)}`;
    }
    const newUser = new User({
      username: unique,
      auth:     { email, password: null },
      linkedServices: [{
        service: 'Discord',
        id:      profile.id,
        username: profile.username,
        email,
        profileImage: `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png`
      }],
      profileImage: profile.avatar ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png` : "default-profile.png",
      techStack: []
    });
    await newUser.save();
    return done(null, newUser);

  } catch (err) {
    return done(err);
  }
});
