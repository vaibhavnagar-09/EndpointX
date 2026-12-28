import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AUTH_COOKIE_NAME } from '../middleware/authMiddleware.js';

const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function signToken(userId) {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction || env.COOKIE_SAME_SITE === 'none',
    sameSite: env.COOKIE_SAME_SITE,
    maxAge: COOKIE_MAX_AGE_MS,
    path: '/',
  };
}

function formatUserResponse(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

// register new user
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email }).select('_id');
  if (existing) {
    throw new ApiError(
      409,
      'An account with this email address already exists.',
      'EMAIL_TAKEN'
    );
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({ name, email, passwordHash });

  const token = signToken(user._id.toString());
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());

  res.status(201).json({
    success: true,
    data: {
      user: formatUserResponse(user),
    },
  });
});

// login user
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // need to include passwordHash since it is hidden by default
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const token = signToken(user._id.toString());
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());

  res.status(200).json({
    success: true,
    data: {
      user: formatUserResponse(user),
    },
  });
});

// logout user and clear cookie
export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProduction || env.COOKIE_SAME_SITE === 'none',
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  });

  res.status(200).json({
    success: true,
    data: { message: 'Logged out successfully.' },
  });
});

// get current logged in user
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});
