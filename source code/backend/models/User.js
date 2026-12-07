const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your full name'],
      trim: true,
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Never return password hash in regular queries
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Non-Binary', 'Other', null, ''],
      default: null,
    },
    dateOfBirth: {
      type: String,
      default: null,
    },
    dob: {
      type: String,
      default: null,
    },
    height: {
      type: Number,
      default: null, // in cm
    },
    weight: {
      type: Number,
      default: null, // in kg
    },
    startingWeight: {
      type: Number,
      default: null,
    },
    targetWeight: {
      type: Number,
      default: null,
    },
    bodyFat: {
      type: Number,
      default: null,
    },
    bio: {
      type: String,
      default: '',
      maxlength: [300, 'Bio cannot exceed 300 characters'],
    },
    avatar: {
      type: String,
      default: null,
    },
    profilePicture: {
      type: String,
      default: null,
    },
    membership: {
      type: String,
      default: 'PRO Elite',
    },
    streak: {
      type: Number,
      default: 0,
    },
    dailyTracking: {
      date: {
        type: String,
        default: () => new Date().toISOString().split('T')[0],
      },
      steps: { type: Number, default: 0 },
      waterMl: { type: Number, default: 0 },
      heartRate: { type: Number, default: null },
      heartRateHistory: {
        type: [
          {
            time: String,
            hr: Number,
          },
        ],
        default: [],
      },
      sleepMinutes: { type: Number, default: null },
    },
    dailyTargets: {
      steps: { type: Number, default: 10000 },
      waterMl: { type: Number, default: 3000 },
      calories: { type: Number, default: 2400 },
      workoutMins: { type: Number, default: 45 },
    },
    reminders: {
      workout: { type: Boolean, default: true },
      meal: { type: Boolean, default: true },
      water: { type: Boolean, default: true },
    },
    preferences: {
      weightUnit: { type: String, default: 'kg' },
      heightUnit: { type: String, default: 'cm' },
      waterUnit: { type: String, default: 'ml' },
      theme: { type: String, default: 'dark' },
      accentColor: { type: String, default: '#16B8B0' },
      notifications: { type: Boolean, default: true },
      emailNewsletter: { type: Boolean, default: true },
      profilePublic: { type: Boolean, default: false },
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        delete ret.password;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

// Pre-save hook: Hash password before saving if modified
UserSchema.pre('save', async function (next) {
  // Sync dob and dateOfBirth
  if (this.isModified('dateOfBirth') && !this.isModified('dob')) {
    this.dob = this.dateOfBirth;
  } else if (this.isModified('dob') && !this.isModified('dateOfBirth')) {
    this.dateOfBirth = this.dob;
  }

  // Sync avatar and profilePicture
  if (this.isModified('avatar') && !this.isModified('profilePicture')) {
    this.profilePicture = this.avatar;
  } else if (this.isModified('profilePicture') && !this.isModified('avatar')) {
    this.avatar = this.profilePicture;
  }

  if (!this.isModified('password')) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with hashed password in database
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate and hash password reset token
UserSchema.methods.getResetPasswordToken = function () {
  // Generate random token
  const resetToken = crypto.randomBytes(20).toString('hex');

  // Hash token and set to resetPasswordToken field
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Set expire time (15 minutes)
  this.resetPasswordExpire = Date.now() + 15 * 60 * 1000;

  return resetToken;
};

module.exports = mongoose.model('User', UserSchema);
