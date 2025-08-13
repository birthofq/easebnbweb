const User = require('../models/User');

const verifyEmail = (action) => async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user.isEmailConfirmed) {
      const restrictedActions = [
        'create_listing',
        'book_listing',
        'become_host',
      ];

      if (restrictedActions.includes(action)) {
        return res.status(403).json({
          message: 'Email verification required for this action',
        });
      }
    }

    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { verifyEmail };
