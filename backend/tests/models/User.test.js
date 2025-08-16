// backend/tests/models/User.test.js
const mongoose = require('mongoose');
const User = require('../../models/User');
const bcrypt = require('bcryptjs');

describe('User Model Tests', () => {
  beforeAll(async () => {
    // Connect to test database
    const uri =
      process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/khomphy_test';
    await mongoose.connect(uri);
  });

  afterAll(async () => {
    // Clean up and close connection
    await mongoose.connection.db.dropDatabase();
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear users collection before each test
    await User.deleteMany({});
  });

  describe('User Model Validation', () => {
    it('should create a valid user', async () => {
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123!',
      };

      const user = new User(userData);
      const savedUser = await user.save();

      expect(savedUser._id).toBeDefined();
      expect(savedUser.firstName).toBe(userData.firstName);
      expect(savedUser.lastName).toBe(userData.lastName);
      expect(savedUser.email).toBe(userData.email);
      expect(savedUser.password).not.toBe(userData.password); // Should be hashed
    });

    it('should require required fields', async () => {
      const user = new User({});

      let error;
      try {
        await user.save();
      } catch (err) {
        error = err;
      }

      expect(error).toBeDefined();
      expect(error.errors.firstName).toBeDefined();
      expect(error.errors.lastName).toBeDefined();
      expect(error.errors.email).toBeDefined();
      expect(error.errors.password).toBeDefined();
    });

    it('should not allow duplicate emails', async () => {
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123!',
      };

      await new User(userData).save();

      const duplicateUser = new User(userData);
      let error;
      try {
        await duplicateUser.save();
      } catch (err) {
        error = err;
      }

      expect(error).toBeDefined();
      expect(error.code).toBe(11000); // MongoDB duplicate key error
    });

    it('should validate email format', async () => {
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'invalid-email',
        password: 'SecurePass123!',
      };

      const user = new User(userData);
      let error;
      try {
        await user.save();
      } catch (err) {
        error = err;
      }

      expect(error).toBeDefined();
      expect(error.errors.email).toBeDefined();
    });

    it('should validate password strength', async () => {
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'weak',
      };

      const user = new User(userData);
      let error;
      try {
        await user.save();
      } catch (err) {
        error = err;
      }

      expect(error).toBeDefined();
      expect(error.errors.password).toBeDefined();
    });
  });

  describe('Password Hashing', () => {
    it('should hash password before saving', async () => {
      const plainPassword = 'SecurePass123!';
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: plainPassword,
      };

      const user = new User(userData);
      await user.save();

      expect(user.password).not.toBe(plainPassword);
      expect(user.password.length).toBeGreaterThan(50); // Hashed passwords are longer
    });

    it('should compare passwords correctly', async () => {
      const plainPassword = 'SecurePass123!';
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: plainPassword,
      };

      const user = new User(userData);
      await user.save();

      const isMatch = await user.comparePassword(plainPassword);
      expect(isMatch).toBe(true);

      const isWrongMatch = await user.comparePassword('wrongpassword');
      expect(isWrongMatch).toBe(false);
    });
  });

  describe('User Methods', () => {
    let user;

    beforeEach(async () => {
      user = new User({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123!',
      });
      await user.save();
    });

    it('should generate full name', () => {
      expect(user.fullName).toBe('John Doe');
    });

    it('should check if user is host', () => {
      expect(user.isHost()).toBe(false);

      user.role = 'host';
      expect(user.isHost()).toBe(true);
    });

    it('should check if user is admin', () => {
      expect(user.isAdmin()).toBe(false);

      user.role = 'admin';
      expect(user.isAdmin()).toBe(true);
    });

    it('should get safe user object', () => {
      const safeUser = user.toSafeObject();

      expect(safeUser.password).toBeUndefined();
      expect(safeUser.verificationToken).toBeUndefined();
      expect(safeUser.resetPasswordToken).toBeUndefined();
      expect(safeUser.firstName).toBe('John');
      expect(safeUser.lastName).toBe('Doe');
      expect(safeUser.email).toBe('john.doe@example.com');
    });

    it('should update verification status', async () => {
      expect(user.isVerified).toBe(false);

      await user.updateOne({ isVerified: true, verificationToken: undefined });
      const updatedUser = await User.findById(user._id);

      expect(updatedUser.isVerified).toBe(true);
      expect(updatedUser.verificationToken).toBeUndefined();
    });
  });

  describe('User Roles and Permissions', () => {
    it('should have default guest role', async () => {
      const user = new User({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123!',
      });

      await user.save();
      expect(user.role).toBe('guest');
    });

    it('should allow role updates', async () => {
      const user = new User({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123!',
      });

      await user.save();

      user.role = 'host';
      await user.save();

      expect(user.role).toBe('host');
    });

    it('should validate role values', async () => {
      const user = new User({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123!',
        role: 'invalid_role',
      });

      let error;
      try {
        await user.save();
      } catch (err) {
        error = err;
      }

      expect(error).toBeDefined();
      expect(error.errors.role).toBeDefined();
    });
  });

  describe('User Email Verification', () => {
    it('should generate verification token on creation', async () => {
      const user = new User({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123!',
      });

      await user.save();

      expect(user.verificationToken).toBeDefined();
      expect(user.verificationToken.length).toBeGreaterThan(20);
      expect(user.isVerified).toBe(false);
    });

    it('should set verification expiry', async () => {
      const user = new User({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123!',
      });

      await user.save();

      expect(user.verificationTokenExpiry).toBeDefined();
      expect(user.verificationTokenExpiry).toBeInstanceOf(Date);
      expect(user.verificationTokenExpiry.getTime()).toBeGreaterThan(
        Date.now()
      );
    });
  });

  describe('User Timestamps', () => {
    it('should set createdAt and updatedAt on creation', async () => {
      const user = new User({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123!',
      });

      await user.save();

      expect(user.createdAt).toBeDefined();
      expect(user.updatedAt).toBeDefined();
      expect(user.createdAt).toBeInstanceOf(Date);
      expect(user.updatedAt).toBeInstanceOf(Date);
    });

    it('should update updatedAt on modification', async () => {
      const user = new User({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'SecurePass123!',
      });

      await user.save();
      const originalUpdatedAt = user.updatedAt;

      // Wait a bit to ensure timestamp difference
      await new Promise((resolve) => setTimeout(resolve, 100));

      user.firstName = 'Jane';
      await user.save();

      expect(user.updatedAt.getTime()).toBeGreaterThan(
        originalUpdatedAt.getTime()
      );
    });
  });
});
