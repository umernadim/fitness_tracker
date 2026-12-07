const User = require('../models/User');
const Workout = require('../models/Workout');
const Meal = require('../models/Meal');
const Goal = require('../models/Goal');
const Schedule = require('../models/Schedule');
const Progress = require('../models/Progress');
const Notification = require('../models/Notification');

/**
 * Safe Demo Seeder
 * Ensures a valid demo account exists for Quick Demo Mode / Instant Login.
 * If the demo user already exists, it is preserved without modification.
 */
const ensureDemoUser = async () => {
  try {
    const demoEmail = 'alex.rivera@fitnexus.io';
    const existing = await User.findOne({ email: demoEmail });

    if (existing) {
      console.log(`[DemoSeeder] Demo account verified: ${demoEmail}`);
      return existing;
    }

    console.log(`[DemoSeeder] Seeding initial demo account for: ${demoEmail}...`);

    const today = new Date().toISOString().split('T')[0];

    const demoUser = await User.create({
      name: 'Alex Rivera',
      email: demoEmail,
      password: 'password123',
      gender: 'Male',
      dateOfBirth: '1996-05-14',
      dob: '1996-05-14',
      height: 178,
      weight: 74.5,
      startingWeight: 79.3,
      targetWeight: 72.0,
      bodyFat: 14.8,
      bio: 'Fitness enthusiast striving for functional strength, athletic agility, and balanced holistic nutrition.',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
      profilePicture: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
      membership: 'PRO Elite',
      streak: 24,
      dailyTracking: {
        date: today,
        steps: 8432,
        waterMl: 2250,
        heartRate: 72,
        heartRateHistory: [
          { time: '06:00', hr: 64 },
          { time: '09:00', hr: 85 },
          { time: '12:00', hr: 78 },
          { time: '15:00', hr: 138 },
          { time: '18:00', hr: 92 },
          { time: '21:00', hr: 72 },
        ],
        sleepMinutes: 465,
      },
    });

    // Seed initial demo workouts
    await Workout.insertMany([
      {
        userId: demoUser._id,
        workoutName: 'Morning Hypertrophy Push',
        exerciseName: 'Incline Dumbbell Press',
        category: 'Upper Body',
        sets: 4,
        reps: 10,
        weight: 28,
        duration: 45,
        date: today,
        notes: 'Felt strong, increased weight on 3rd set. Clean lockouts.',
        completed: true,
      },
      {
        userId: demoUser._id,
        workoutName: 'Heavy Leg Day Anchor',
        exerciseName: 'Barbell Back Squats',
        category: 'Gym',
        sets: 5,
        reps: 8,
        weight: 105,
        duration: 55,
        date: '2026-11-05',
        notes: 'Hit all sets with parallel depth. Great hamstring engagement.',
        completed: true,
      },
      {
        userId: demoUser._id,
        workoutName: 'Midweek Recovery Flow',
        exerciseName: 'Deep Pigeon & Spine Roll',
        category: 'Yoga',
        sets: 3,
        reps: 12,
        weight: 0,
        duration: 25,
        date: '2026-11-04',
        notes: 'Relieved lower back tightness from sitting. Excellent breath rhythm.',
        completed: true,
      },
    ]);

    // Seed initial demo meals
    await Meal.insertMany([
      {
        userId: demoUser._id,
        foodName: 'Scrambled Eggs with Turkey Bacon & Avocado',
        mealType: 'Breakfast',
        quantity: '1 serving',
        calories: 420,
        protein: 34,
        carbohydrates: 8,
        fats: 28,
        date: today,
        notes: '3 eggs, 2 slices uncured turkey bacon, half avocado.',
      },
      {
        userId: demoUser._id,
        foodName: 'Superfood Berry & Spinach Protein Smoothie',
        mealType: 'Snacks',
        quantity: '1 tall shake (350ml)',
        calories: 290,
        protein: 26,
        carbohydrates: 36,
        fats: 5,
        date: today,
        notes: 'Whey protein, blueberries, spinach, coconut water.',
      },
      {
        userId: demoUser._id,
        foodName: 'Grilled Salmon & Quinoa Power Bowl',
        mealType: 'Lunch',
        quantity: '1 bowl',
        calories: 580,
        protein: 44,
        carbohydrates: 48,
        fats: 22,
        date: today,
        notes: 'Wild salmon fillet, tri-color quinoa, roasted sweet potatoes.',
      },
      {
        userId: demoUser._id,
        foodName: 'Chicken Breast, Brown Rice & Broccoli',
        mealType: 'Dinner',
        quantity: '1 plate',
        calories: 510,
        protein: 48,
        carbohydrates: 52,
        fats: 12,
        date: today,
        notes: 'Lean grilled chicken with steamed broccoli.',
      },
    ]);

    // Seed initial demo goals
    await Goal.insertMany([
      {
        userId: demoUser._id,
        title: 'Lean Bodyweight Target',
        category: 'Weight Loss',
        targetValue: 72.0,
        currentValue: 74.5,
        unit: 'kg',
        deadline: '2026-12-31',
        status: 'In Progress',
        completed: false,
        notes: 'Maintain muscle mass while dropping remaining body fat.',
      },
      {
        userId: demoUser._id,
        title: 'Daily Active Step Count',
        category: 'Daily Steps',
        targetValue: 10000,
        currentValue: 8432,
        unit: 'steps/day',
        deadline: 'Daily',
        status: 'In Progress',
        completed: false,
        notes: 'Hit at least 8k before dinner.',
      },
    ]);

    // Seed initial demo schedules
    await Schedule.insertMany([
      {
        userId: demoUser._id,
        title: 'Upper Body Power & Core',
        activityType: 'Workout',
        category: 'Gym',
        date: today,
        time: '07:30 AM',
        duration: '50 min',
        notes: 'Incline bench press, weighted dips, and hanging leg raises.',
        completed: true,
      },
    ]);

    // Seed initial demo progress
    await Progress.insertMany([
      {
        userId: demoUser._id,
        date: today,
        weight: 74.5,
        chest: 105.0,
        waist: 81.5,
        hips: 95.0,
        arms: 38.0,
        bodyFat: 14.8,
        notes: 'Abdominal vascularity showing. Surpassed 4.8kg total drop!',
      },
    ]);

    // Seed initial demo notifications
    await Notification.insertMany([
      {
        userId: demoUser._id,
        type: 'workout',
        title: 'Upcoming Workout Reminder',
        message: 'Upper Body Power & Core is scheduled today at 07:30 AM.',
        icon: 'Dumbbell',
        read: false,
      },
    ]);

    console.log(`[DemoSeeder] Demo account successfully initialized.`);
    return demoUser;
  } catch (err) {
    console.error(`[DemoSeeder] Safe seed warning: ${err.message}`);
  }
};

module.exports = { ensureDemoUser };
