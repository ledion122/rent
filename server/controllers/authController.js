const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { generateToken, generateRefreshToken } = require('../utils/generateToken');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/emailService');

const isProd = process.env.NODE_ENV === 'production';

const setTokenCookies = (res, token, refreshToken) => {
  // Client and API can live on different domains (Vercel), so cross-site cookies need SameSite=None + Secure.
  const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  };
  res.cookie('token', token, { ...cookieOptions, maxAge: 30 * 24 * 60 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...cookieOptions, maxAge: 90 * 24 * 60 * 60 * 1000 });
};

const clearTokenCookies = (res) => {
  const opts = { httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax', expires: new Date(0) };
  res.cookie('token', '', opts);
  res.cookie('refreshToken', '', opts);
};

const publicUser = (user) => ({
  _id: user._id,
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  phone: user.phone,
  role: user.role,
  profilePhoto: user.profilePhoto,
  verificationStatus: user.verificationStatus,
  driverLicense: user.driverLicense,
  isEmailVerified: user.isEmailVerified,
  createdAt: user.createdAt,
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const issueTokens = async (res, user) => {
  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });
  setTokenCookies(res, token, refreshToken);
  return { token, refreshToken };
};

exports.register = async (req, res, next) => {
  try {
    const { firstName, lastName, phone, password } = req.body;
    const email = String(req.body.email || '').trim().toLowerCase();
    // Never trust the client with privileged roles.
    const role = req.body.role === 'business' ? 'business' : 'individual';

    if (!firstName || !lastName) return res.status(400).json({ message: 'Emri dhe mbiemri janë të detyrueshëm' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ message: 'Email-i nuk është i vlefshëm' });
    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: 'Fjalëkalimi duhet të ketë të paktën 6 karaktere' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: 'Ky email është i regjistruar tashmë' });

    const emailVerificationToken = crypto.randomBytes(32).toString('hex');
    const user = await User.create({ firstName, lastName, email, phone, password, role, emailVerificationToken });

    sendVerificationEmail(email, emailVerificationToken, firstName, req.get('origin'));

    const tokens = await issueTokens(res, user);
    res.status(201).json({ success: true, ...tokens, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const { password } = req.body;

    if (!email || !password) return res.status(400).json({ message: 'Shkruani email-in dhe fjalëkalimin' });

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Email-i ose fjalëkalimi është i gabuar' });
    }

    const tokens = await issueTokens(res, user);
    res.json({ success: true, ...tokens, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

exports.logout = async (req, res, next) => {
  try {
    if (req.user) {
      req.user.refreshToken = undefined;
      await req.user.save({ validateBeforeSave: false });
    }
    clearTokenCookies(res);
    res.json({ success: true, message: 'Dolët me sukses' });
  } catch (error) {
    next(error);
  }
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const user = await User.findOne({ emailVerificationToken: req.params.token });
    if (!user) return res.status(400).json({ message: 'Linku i verifikimit është i pavlefshëm ose ka skaduar' });

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    await user.save({ validateBeforeSave: false });

    res.json({ success: true, message: 'Email-i u verifikua me sukses' });
  } catch (error) {
    next(error);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ email });

    // Same answer either way, so the endpoint cannot be used to discover registered emails.
    if (user) {
      const resetToken = crypto.randomBytes(32).toString('hex');
      user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      user.resetPasswordExpire = Date.now() + 60 * 60 * 1000;
      await user.save({ validateBeforeSave: false });
      await sendPasswordResetEmail(email, resetToken, user.firstName, req.get('origin'));
    }

    res.json({ success: true, message: 'Nëse ky email ekziston, do të merrni një link për rivendosje.' });
  } catch (error) {
    next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: 'Fjalëkalimi duhet të ketë të paktën 6 karaktere' });
    }

    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpire: { $gt: Date.now() },
    });
    if (!user) return res.status(400).json({ message: 'Linku është i pavlefshëm ose ka skaduar' });

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    user.refreshToken = undefined;
    await user.save();

    res.json({ success: true, message: 'Fjalëkalimi u ndryshua. Tani mund të kyçeni.' });
  } catch (error) {
    next(error);
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!refreshToken) return res.status(401).json({ message: 'No refresh token provided' });

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const tokens = await issueTokens(res, user);
    res.json({ success: true, ...tokens });
  } catch (error) {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
};

exports.getMe = async (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
};

exports.publicUser = publicUser;
