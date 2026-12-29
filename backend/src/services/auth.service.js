import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Tenant } from '../models/Tenant.js';
import { securityConfig } from '../config/security.config.js';
import { ConflictError, UnauthorizedError, ValidationError } from '../utils/errors.js';

function slugify(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 32);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'tenant'}-${suffix}`;
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      tid: String(user.tenantId),
      role: user.role,
      tv: user.tokenVersion,
    },
    securityConfig.jwtSecret,
    { expiresIn: securityConfig.jwtExpiresIn }
  );
}

export async function registerUser({ name, email, password }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ConflictError('An account with this email already exists', 'EMAIL_IN_USE');
  }

  const passwordHash = await bcrypt.hash(password, securityConfig.bcryptRounds);
  const userId = new mongoose.Types.ObjectId();
  const tenantId = new mongoose.Types.ObjectId();

  const tenant = await Tenant.create({
    _id: tenantId,
    name: `${name}'s Workspace`,
    slug: slugify(name),
    ownerId: userId,
    status: 'active',
  });

  const user = await User.create({
    _id: userId,
    name,
    email: email.toLowerCase(),
    passwordHash,
    tenantId: tenant._id,
    role: 'owner',
  });

  const token = signToken(user);
  return { user: user.toJSON(), tenant: tenant.toJSON(), token };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const tenant = await Tenant.findById(user.tenantId);
  const token = signToken(user);
  return { user: user.toJSON(), tenant: tenant?.toJSON() ?? null, token };
}

export async function revokeUserSessions(userId) {
  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
}

export async function updateUserProfile(userId, { name }) {
  const user = await User.findByIdAndUpdate(userId, { name }, { new: true });
  return user?.toJSON() ?? null;
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new UnauthorizedError('User not found');
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new ValidationError('Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, securityConfig.bcryptRounds);
  user.tokenVersion += 1;
  await user.save();
  return signToken(user);
}
