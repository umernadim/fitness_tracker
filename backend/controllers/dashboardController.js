const Workout = require('../models/Workout');
const Meal = require('../models/Meal');
const Goal = require('../models/Goal');
const Schedule = require('../models/Schedule');
const Progress = require('../models/Progress');
const User = require('../models/User');

const CATEGORY_COLORS = {
  Gym: '#16B8B0',
  Strength: '#16B8B0',
  'Upper Body': '#16B8B0',
  Cardio: '#38BDF8',
  Running: '#38BDF8',
  Yoga: '#FB923C',
  Stretching: '#FB923C',
  Boxing: '#F472B6',
  HIIT: '#F472B6',
};

/**
 * @desc    Get aggregated dashboard statistics for authenticated user
 * @route   GET /api/dashboard
 * @access  Private
 */
const getDashboardData = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const today = new Date().toISOString().split('T')[0];

    // 1. User profile data & targets
    const user = await User.findById(userId);
    const dailyTargets = {
      steps: user?.dailyTargets?.steps ?? 10000,
      waterMl: user?.dailyTargets?.waterMl ?? 3000,
      calories: user?.dailyTargets?.calories ?? 2400,
      workoutMins: user?.dailyTargets?.workoutMins ?? 45,
    };

    const userTracking =
      user?.dailyTracking && user.dailyTracking.date === today
        ? {
            date: today,
            steps: Number(user.dailyTracking.steps || 0),
            waterMl: Number(user.dailyTracking.waterMl || 0),
            heartRate: user.dailyTracking.heartRate ?? null,
            heartRateHistory: Array.isArray(user.dailyTracking.heartRateHistory)
              ? user.dailyTracking.heartRateHistory
              : [],
            sleepMinutes: user.dailyTracking.sleepMinutes ?? null,
          }
        : {
            date: today,
            steps: 0,
            waterMl: 0,
            heartRate: null,
            heartRateHistory: [],
            sleepMinutes: null,
          };

    // 2. Workouts stats (strictly filtered by authenticated userId)
    const allUserWorkouts = await Workout.find({ userId }).sort({ date: -1, createdAt: -1 });
    const completedWorkouts = allUserWorkouts.filter((w) => w.completed !== false);
    const totalWorkouts = allUserWorkouts.length;
    const todayWorkouts = allUserWorkouts.filter((w) => w.date === today);
    const recentWorkouts = allUserWorkouts.slice(0, 4);

    // Activity distribution calculated from actual completed workouts
    const categoryTotals = {};
    completedWorkouts.forEach((w) => {
      const cat = (w.category || 'Gym').trim();
      if (!categoryTotals[cat]) {
        categoryTotals[cat] = { count: 0, minutes: 0 };
      }
      categoryTotals[cat].count += 1;
      categoryTotals[cat].minutes += Number(w.duration || 0);
    });

    const totalCompletedCount = completedWorkouts.length;
    const fallbackColors = ['#16B8B0', '#38BDF8', '#FB923C', '#F472B6', '#A78BFA'];
    const activityDistribution =
      totalCompletedCount > 0
        ? Object.entries(categoryTotals)
            .sort((a, b) => b[1].count - a[1].count)
            .map(([name, stats], idx) => ({
              name,
              count: stats.count,
              minutes: stats.minutes,
              value: Math.round((stats.count / totalCompletedCount) * 100),
              color: CATEGORY_COLORS[name] || fallbackColors[idx % fallbackColors.length],
            }))
        : [];

    // Summary card derivations from actual workout records
    const runningWorkouts = completedWorkouts.filter((w) => {
      const cat = (w.category || '').toLowerCase();
      const text = `${w.workoutName || ''} ${w.exerciseName || ''}`.toLowerCase();
      return cat === 'cardio' || cat === 'running' || /\b(run|running|jog|sprint|5k|10k|treadmill)\b/.test(text);
    });
    const runningDistanceKm = Number(
      runningWorkouts
        .reduce((sum, w) => sum + Number(w.distanceKm || Number(w.duration || 0) * 0.15), 0)
        .toFixed(1)
    );

    const liftingWorkouts = completedWorkouts.filter((w) => {
      const cat = (w.category || '').toLowerCase();
      return ['gym', 'strength', 'upper body', 'lower body'].includes(cat) || Number(w.weight || 0) > 0;
    });
    const weightLiftingVolume = liftingWorkouts.reduce(
      (sum, w) => sum + Number(w.sets || 0) * Number(w.reps || 0) * Number(w.weight || 0),
      0
    );

    // 3. Nutrition stats (Today's calories & macros via aggregation)
    const todayNutritionAgg = await Meal.aggregate([
      {
        $match: {
          userId,
          date: today,
        },
      },
      {
        $group: {
          _id: null,
          totalCalories: { $sum: '$calories' },
          totalProtein: { $sum: '$protein' },
          totalCarbohydrates: { $sum: '$carbohydrates' },
          totalFats: { $sum: '$fats' },
          mealCount: { $sum: 1 },
        },
      },
    ]);

    const nutrition = todayNutritionAgg[0] || {
      totalCalories: 0,
      totalProtein: 0,
      totalCarbohydrates: 0,
      totalFats: 0,
      mealCount: 0,
    };

    // 4. Progress records & weight stats (null when no data exists)
    const progressRecords = await Progress.find({ userId }).sort({ date: 1, createdAt: 1 });

    const currentWeight =
      progressRecords.length > 0
        ? progressRecords[progressRecords.length - 1].weight
        : (user?.weight ?? null);

    const startingWeight =
      progressRecords.length > 0
        ? (user?.startingWeight ?? progressRecords[0].weight)
        : (user?.startingWeight ?? user?.weight ?? null);

    const weightChange =
      currentWeight !== null && startingWeight !== null
        ? Number((currentWeight - startingWeight).toFixed(1))
        : null;

    // 5. Weekly Workout Activity (last 7 days aggregation from completed workouts)
    const past7Days = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateString = d.toISOString().split('T')[0];
      const dayName = dayNames[d.getDay()];
      past7Days.push({ date: dateString, day: dayName });
    }

    const startDateStr = past7Days[0].date;
    const endDateStr = past7Days[6].date;

    const weeklyWorkoutsAgg = await Workout.aggregate([
      {
        $match: {
          userId,
          completed: { $ne: false },
          date: { $gte: startDateStr, $lte: endDateStr },
        },
      },
      {
        $group: {
          _id: '$date',
          totalDuration: { $sum: '$duration' },
          workoutCount: { $sum: 1 },
          estimatedCalories: { $sum: { $multiply: ['$duration', 8] } },
        },
      },
    ]);

    const weeklyActivityMap = {};
    weeklyWorkoutsAgg.forEach((item) => {
      weeklyActivityMap[item._id] = item;
    });

    const weeklyActivity = past7Days.map(({ date, day }) => {
      const agg = weeklyActivityMap[date];
      return {
        date,
        day,
        workoutMins: agg ? agg.totalDuration : 0,
        targetMins: dailyTargets.workoutMins,
        calories: agg ? agg.estimatedCalories : 0,
      };
    });

    // 6. Fitness Goals Statistics
    const goals = await Goal.find({ userId });
    const totalGoals = goals.length;
    const completedGoals = goals.filter((g) => g.completed).length;
    const goalCompletionPercentage =
      totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

    // 7. Upcoming Schedules (today or future dates)
    const upcomingSchedules = await Schedule.find({
      userId,
      date: { $gte: today },
    })
      .sort({ date: 1, time: 1 })
      .limit(6);

    res.status(200).json({
      success: true,
      data: {
        date: today,
        dailyTracking: userTracking,
        dailyTargets,
        workouts: {
          todayCount: todayWorkouts.length,
          todayWorkouts,
          totalCount: totalWorkouts,
          completedCount: totalCompletedCount,
          recent: recentWorkouts,
          runningDistanceKm,
          runningCount: runningWorkouts.length,
          weightLiftingSessions: liftingWorkouts.length,
          weightLiftingVolume,
        },
        nutrition: {
          todayCalories: nutrition.totalCalories,
          todayProtein: nutrition.totalProtein,
          todayCarbs: nutrition.totalCarbohydrates,
          todayFats: nutrition.totalFats,
          mealCount: nutrition.mealCount,
          calorieTarget: dailyTargets.calories,
        },
        progress: {
          currentWeight,
          startingWeight,
          targetWeight: user?.targetWeight ?? null,
          weightChange,
          totalEntries: progressRecords.length,
          latestRecords: progressRecords.slice(-5),
        },
        weeklyActivity,
        activityDistribution,
        goals: {
          total: totalGoals,
          completed: completedGoals,
          completionPercentage: goalCompletionPercentage,
          activeGoals: goals,
        },
        upcomingSchedules,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardData,
};
