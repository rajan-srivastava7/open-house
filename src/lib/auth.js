import { SignJWT, jwtVerify } from 'jose';
import bcrypt from "bcryptjs";
import { JWT_SECRET } from './constants';

const SECRET_KEY = new TextEncoder().encode(JWT_SECRET);

if (!SECRET_KEY) {
  throw new Error('JWT_SECRET is not defined in your .env file');
}

export async function hashPassword(password) {
  return await bcrypt.hash(password, 12);
}

export async function verifyPassword(password, hashedPassword) {
  return await bcrypt.compare(password, hashedPassword);
}

export async function generateToken(payload) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(SECRET_KEY);
  return token;
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return payload;
  } catch (error) {
    console.error('Invalid token:', error.message);
    return null;
  }
}