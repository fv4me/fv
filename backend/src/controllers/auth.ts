import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { generateToken } from '../utils/jwt';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function login(req: Request, res: Response) {
  try {
    const { userTag, password } = req.body;

    if (!userTag || !password) {
      return res.status(400).json({ error: 'userTag and password required' });
    }

    const user = await prisma.user.findUnique({
      where: { tag: userTag },
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken({
      userId: user.id,
      userTag: user.tag,
      isAdmin: user.isAdmin,
    });

    res.json({
      token,
      user: {
        id: user.id,
        tag: user.tag,
        isAdmin: user.isAdmin,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function verifyToken(req: Request, res: Response) {
  res.json({
    valid: true,
    user: req.user,
  });
}
