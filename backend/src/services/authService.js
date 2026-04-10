const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

class AuthService {
  async signup(email, password) {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new Error("User already exists");
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
      },
    });

    // Generate tokens
    const accessToken = this.generateAccessToken(user.id);
    const refreshToken = await this.generateRefreshToken(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
      accessToken,
      refreshToken: refreshToken.token,
    };
  }

  async login(email, password) {
    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new Error("Invalid credentials");
    }

    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      throw new Error("Invalid credentials");
    }

    // Generate tokens
    const accessToken = this.generateAccessToken(user.id);
    const refreshToken = await this.generateRefreshToken(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      },
      accessToken,
      refreshToken: refreshToken.token,
    };
  }

  async refreshToken(refreshTokenString) {
    try {
      // Verify refresh token
      const decoded = jwt.verify(
        refreshTokenString,
        process.env.JWT_REFRESH_SECRET,
      );

      // Check if refresh token exists in database
      const refreshToken = await prisma.refreshToken.findUnique({
        where: { token: refreshTokenString },
      });

      if (!refreshToken || refreshToken.expiresAt < new Date()) {
        throw new Error("Invalid refresh token");
      }

      // Generate new access token
      const accessToken = this.generateAccessToken(decoded.userId);

      return { accessToken };
    } catch (error) {
      throw new Error("Invalid refresh token");
    }
  }

  generateAccessToken(userId) {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "15m",
    });
  }

  async generateRefreshToken(userId) {
    const token = jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    const refreshToken = await prisma.refreshToken.create({
      data: {
        token,
        userId,
        expiresAt,
      },
    });

    return refreshToken;
  }

  async logout(refreshTokenString) {
    await prisma.refreshToken.deleteMany({
      where: { token: refreshTokenString },
    });
  }
}

module.exports = new AuthService();
