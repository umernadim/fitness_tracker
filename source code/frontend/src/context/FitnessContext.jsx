import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  initialWorkouts,
  initialFoodCatalog,
  initialNutritionGoals,
} from '../data/mockData';
import { getStorageItem, setStorageItem, removeStorageItem } from '../utils/localStorage';
import { useAuth } from './AuthContext';
import { workoutService } from '../services/workoutService';
import { nutritionService } from '../services/nutritionService';
import { goalService } from '../services/goalService';
import { scheduleService } from '../services/scheduleService';
import { progressService } from '../services/progressService';
import { notificationService } from '../services/notificationService';
import { dashboardService } from '../services/dashboardService';
import { userService } from '../services/userService';

const FitnessContext = createContext();

const STORAGE_KEYS = {
  WORKOUTS: 'fitnexus_workouts',
  USER_WORKOUTS: 'fitnexus_user_workouts',
  FOOD_CATALOG: 'fitnexus_food_catalog',
  LOGGED_MEALS: 'fitnexus_logged_meals',
  GOALS: 'fitnexus_goals',
  SCHEDULES: 'fitnexus_schedules',
  PROGRESS: 'fitnexus_progress_history',
  NOTIFICATIONS: 'fitnexus_notifications',
  METRICS: 'fitnexus_metrics',
  NUTRITION_GOALS: 'fitnexus_nutrition_goals',
  ACTIVE_USER_ID: 'fitnexus_active_user_id',
};

const getTodayStr = () => new Date().toISOString().split('T')[0];

const createEmptyMetrics = (targets = {}, tracking = null) => {
  const today = getTodayStr();
  const isTodayTracking = tracking && (!tracking.date || tracking.date === today);
  const steps = isTodayTracking ? Number(tracking.steps || 0) : 0;
  const waterMl = isTodayTracking ? Number(tracking.waterMl || 0) : 0;
  const heartRate = isTodayTracking ? (tracking.heartRate ?? null) : null;
  const heartRateHistory =
    isTodayTracking && Array.isArray(tracking.heartRateHistory)
      ? tracking.heartRateHistory
      : [];
  const sleepMinutes = isTodayTracking ? (tracking.sleepMinutes ?? null) : null;

  const stepsGoal = Number(targets?.steps || 10000);
  const waterGoal = Number(targets?.waterMl || 3000);
  const calorieGoal = Number(targets?.calories || 2400);

  const stepsPct = stepsGoal > 0 ? Math.round((steps / stepsGoal) * 100) : 0;
  const waterPct = waterGoal > 0 ? Math.round((waterMl / waterGoal) * 100) : 0;

  return {
    steps: {
      current: steps,
      goal: stepsGoal,
      caloriesBurned: Math.round(steps * 0.045),
      distanceKm: Number((steps * 0.00075).toFixed(2)),
      trend: steps > 0 ? `${stepsPct}% of daily target` : '0% of daily target',
    },
    water: {
      current: waterMl,
      goal: waterGoal,
      unit: 'ml',
      glasses: Math.round(waterMl / 250),
      targetGlasses: Math.round(waterGoal / 250),
      trend: waterMl > 0 ? `${waterPct}% of daily target` : 'Start tracking your water intake',
    },
    calories: {
      consumed: 0,
      target: calorieGoal,
      burned: 0,
      remaining: calorieGoal,
      net: 0,
    },
    heartRate: {
      current: heartRate,
      unit: 'BPM',
      resting: heartRate,
      peak:
        heartRateHistory.length > 0
          ? Math.max(...heartRateHistory.map((h) => Number(h.hr || 0)))
          : heartRate,
      status: heartRate ? 'Optimal Resting' : 'No heart rate data available',
      sparkline: heartRateHistory,
    },
    sleepMinutes,
  };
};

export const FitnessProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const activeUserId = user?._id || user?.id || null;

  // 1. Workouts discovery catalog (shared library)
  const [workouts, setWorkouts] = useState(() =>
    getStorageItem(STORAGE_KEYS.WORKOUTS, initialWorkouts)
  );

  // 2. User-specific logged workout sessions (starts empty; loaded from MongoDB per user)
  const [userWorkouts, setUserWorkouts] = useState([]);

  // 3. Food Catalog (shared library) & User-specific Meals
  const [foodCatalog] = useState(() =>
    getStorageItem(STORAGE_KEYS.FOOD_CATALOG, initialFoodCatalog)
  );

  const [loggedMeals, setLoggedMeals] = useState([]);

  const [nutritionGoals, setNutritionGoals] = useState(() =>
    getStorageItem(STORAGE_KEYS.NUTRITION_GOALS, initialNutritionGoals)
  );

  // 4. User-specific Goals
  const [goals, setGoals] = useState([]);

  // 5. User-specific Schedules
  const [schedules, setSchedules] = useState([]);

  // 6. User-specific Progress History
  const [progressHistory, setProgressHistory] = useState([]);

  // 7. User-specific Notifications
  const [notifications, setNotifications] = useState([]);

  // 8. User-specific Live Metrics (Steps, Water, Heart Rate, Calories, Sleep)
  const [metrics, setMetrics] = useState(() => createEmptyMetrics());
  const metricsRef = useRef(metrics);
  useEffect(() => {
    metricsRef.current = metrics;
  }, [metrics]);

  // Aggregated dashboard payload from /api/dashboard
  const [dashboardData, setDashboardData] = useState(null);

  // 9. Modals / Interactive Active Items
  const [selectedWorkout, setSelectedWorkout] = useState(null);
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [activeSession, setActiveSession] = useState(null);

  // Loading state
  const [isDataLoading, setIsDataLoading] = useState(false);

  const applyDashboardMetrics = useCallback((dash) => {
    if (!dash) return;
    setMetrics((prev) => {
      const next = createEmptyMetrics(dash.dailyTargets, dash.dailyTracking);
      const consumed = Number(dash.nutrition?.todayCalories ?? prev.calories.consumed ?? 0);
      const target = Number(dash.dailyTargets?.calories ?? next.calories.target ?? 2400);
      next.calories = {
        ...next.calories,
        consumed,
        target,
        remaining: Math.max(0, target - consumed),
      };
      metricsRef.current = next;
      return next;
    });
  }, []);

  const refreshDashboard = useCallback(async () => {
    const token = localStorage.getItem('fitnexus_token');
    if (!token) return null;
    try {
      const dashRes = await dashboardService.getDashboardData();
      if (dashRes?.data) {
        setDashboardData(dashRes.data);
        applyDashboardMetrics(dashRes.data);
        return dashRes.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Dashboard refresh notice:', err.message);
    }
    return null;
  }, [applyDashboardMetrics]);

  // Fetch initial live data from backend for logged in user
  const fetchBackendData = useCallback(async () => {
    const token = localStorage.getItem('fitnexus_token');
    if (!token) return;

    setIsDataLoading(true);
    try {
      const [wkRes, mealRes, goalRes, schRes, progRes, notifRes, dashRes] = await Promise.all([
        workoutService.getWorkouts().catch(() => null),
        nutritionService.getMeals().catch(() => null),
        goalService.getGoals().catch(() => null),
        scheduleService.getSchedules().catch(() => null),
        progressService.getProgress().catch(() => null),
        notificationService.getNotifications().catch(() => null),
        dashboardService.getDashboardData().catch(() => null),
      ]);

      if (wkRes && Array.isArray(wkRes.data)) {
        setUserWorkouts(wkRes.data);
      } else {
        setUserWorkouts([]);
      }

      if (mealRes && Array.isArray(mealRes.data)) {
        setLoggedMeals(mealRes.data);
      } else {
        setLoggedMeals([]);
      }

      if (goalRes && Array.isArray(goalRes.data)) {
        setGoals(goalRes.data);
      } else {
        setGoals([]);
      }

      if (schRes && Array.isArray(schRes.data)) {
        setSchedules(schRes.data);
      } else {
        setSchedules([]);
      }

      if (progRes && Array.isArray(progRes.data)) {
        setProgressHistory(progRes.data);
      } else {
        setProgressHistory([]);
      }

      if (notifRes && Array.isArray(notifRes.data)) {
        setNotifications(notifRes.data);
      } else {
        setNotifications([]);
      }

      if (dashRes?.data) {
        setDashboardData(dashRes.data);
        applyDashboardMetrics(dashRes.data);
      } else {
        setDashboardData(null);
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend fetch notice:', err.message);
    } finally {
      setIsDataLoading(false);
    }
  }, [applyDashboardMetrics]);

  // Synchronize user-scoped data whenever authenticated user changes or logs out
  useEffect(() => {
    if (!isAuthenticated || !activeUserId) {
      setUserWorkouts([]);
      setLoggedMeals([]);
      setGoals([]);
      setSchedules([]);
      setProgressHistory([]);
      setNotifications([]);
      setDashboardData(null);
      const empty = createEmptyMetrics();
      setMetrics(empty);
      metricsRef.current = empty;
      removeStorageItem(STORAGE_KEYS.USER_WORKOUTS);
      removeStorageItem(STORAGE_KEYS.LOGGED_MEALS);
      removeStorageItem(STORAGE_KEYS.GOALS);
      removeStorageItem(STORAGE_KEYS.SCHEDULES);
      removeStorageItem(STORAGE_KEYS.PROGRESS);
      removeStorageItem(STORAGE_KEYS.NOTIFICATIONS);
      removeStorageItem(STORAGE_KEYS.METRICS);
      removeStorageItem(STORAGE_KEYS.ACTIVE_USER_ID);
      return;
    }

    const previousUserId = localStorage.getItem(STORAGE_KEYS.ACTIVE_USER_ID);
    if (previousUserId !== String(activeUserId)) {
      setUserWorkouts([]);
      setLoggedMeals([]);
      setGoals([]);
      setSchedules([]);
      setProgressHistory([]);
      setNotifications([]);
      setDashboardData(null);
      const initialForUser = createEmptyMetrics();
      setMetrics(initialForUser);
      metricsRef.current = initialForUser;
      localStorage.setItem(STORAGE_KEYS.ACTIVE_USER_ID, String(activeUserId));
    }

    fetchBackendData();
  }, [isAuthenticated, activeUserId, fetchBackendData]);

  // Local storage persistence effects for shared catalog & authenticated user cache
  useEffect(() => { setStorageItem(STORAGE_KEYS.WORKOUTS, workouts); }, [workouts]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.FOOD_CATALOG, foodCatalog); }, [foodCatalog]);
  useEffect(() => { setStorageItem(STORAGE_KEYS.NUTRITION_GOALS, nutritionGoals); }, [nutritionGoals]);
  useEffect(() => {
    if (!isAuthenticated || !activeUserId) return;
    setStorageItem(STORAGE_KEYS.USER_WORKOUTS, userWorkouts);
    setStorageItem(STORAGE_KEYS.LOGGED_MEALS, loggedMeals);
    setStorageItem(STORAGE_KEYS.GOALS, goals);
    setStorageItem(STORAGE_KEYS.SCHEDULES, schedules);
    setStorageItem(STORAGE_KEYS.PROGRESS, progressHistory);
    setStorageItem(STORAGE_KEYS.NOTIFICATIONS, notifications);
    setStorageItem(STORAGE_KEYS.METRICS, metrics);
  }, [
    isAuthenticated,
    activeUserId,
    userWorkouts,
    loggedMeals,
    goals,
    schedules,
    progressHistory,
    notifications,
    metrics,
  ]);

  // Derived today's live nutrition totals
  const nutritionTotals = useMemo(() => {
    const today = getTodayStr();
    const todaysMeals = loggedMeals.filter((meal) => !meal.date || meal.date === today);
    return todaysMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + Number(meal.calories || 0),
        protein: acc.protein + Number(meal.protein || 0),
        carbs: acc.carbs + Number(meal.carbohydrates || meal.carbs || 0),
        fats: acc.fats + Number(meal.fats || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 }
    );
  }, [loggedMeals]);

  // Sync calories in metrics when today's meals change
  useEffect(() => {
    setMetrics((prev) => ({
      ...prev,
      calories: {
        ...prev.calories,
        consumed: nutritionTotals.calories,
        remaining: Math.max(0, prev.calories.target - nutritionTotals.calories),
      },
    }));
  }, [nutritionTotals.calories]);

  // Workouts Actions
  const toggleFavoriteWorkout = (workoutId) => {
    setWorkouts((prev) =>
      prev.map((w) => (w.id === workoutId || w._id === workoutId ? { ...w, isFavorite: !w.isFavorite } : w))
    );
  };

  const addWorkoutToCatalog = (newWorkout) => {
    const item = {
      ...newWorkout,
      id: `wk-${Date.now()}`,
      rating: 5.0,
      isFavorite: false,
    };
    setWorkouts((prev) => [item, ...prev]);
    return item;
  };

  // User Workout Session Records (Manage Page)
  const addUserWorkout = async (workoutData) => {
    try {
      const res = await workoutService.createWorkout(workoutData);
      if (res?.data) {
        setUserWorkouts((prev) => [res.data, ...prev]);
        addNotification({
          type: 'workout',
          title: 'Workout Logged Successfully!',
          message: `${res.data.workoutName || 'New Session'} has been added to your training history.`,
          icon: 'Dumbbell',
        });
        refreshDashboard();
        return res.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend createWorkout failed, saving locally:', err);
    }

    // Fallback local creation
    const item = {
      ...workoutData,
      id: `uwk-${Date.now()}`,
      _id: `uwk-${Date.now()}`,
      date: workoutData.date || getTodayStr(),
      completed: workoutData.completed !== undefined ? workoutData.completed : true,
    };
    setUserWorkouts((prev) => [item, ...prev]);
    addNotification({
      type: 'workout',
      title: 'Workout Logged Successfully!',
      message: `${workoutData.workoutName || 'New Session'} has been added to your training history.`,
      icon: 'Dumbbell',
    });
    return item;
  };

  const updateUserWorkout = async (id, updatedData) => {
    try {
      const res = await workoutService.updateWorkout(id, updatedData);
      if (res?.data) {
        setUserWorkouts((prev) =>
          prev.map((w) => (w._id === id || w.id === id ? res.data : w))
        );
        refreshDashboard();
        return res.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend updateWorkout failed, updating locally:', err);
    }

    setUserWorkouts((prev) =>
      prev.map((w) => (w.id === id || w._id === id ? { ...w, ...updatedData } : w))
    );
  };

  const deleteUserWorkout = async (id) => {
    try {
      await workoutService.deleteWorkout(id);
      setUserWorkouts((prev) => prev.filter((w) => w.id !== id && w._id !== id));
      refreshDashboard();
      return;
    } catch (err) {
      console.warn('[FitnessContext] Backend deleteWorkout failed, deleting locally:', err);
    }
    setUserWorkouts((prev) => prev.filter((w) => w.id !== id && w._id !== id));
  };

  // Nutrition & Food Actions
  const addLoggedMeal = async (mealData) => {
    try {
      const res = await nutritionService.createMeal(mealData);
      if (res?.data) {
        setLoggedMeals((prev) => [res.data, ...prev]);
        addNotification({
          type: 'meal',
          title: 'Meal Logged',
          message: `Added ${mealData.name || mealData.foodName} (${mealData.calories} kcal) to today's diet log.`,
          icon: 'Utensils',
        });
        refreshDashboard();
        return res.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend createMeal failed, saving locally:', err);
    }

    const item = {
      ...mealData,
      id: `log-${Date.now()}`,
      _id: `log-${Date.now()}`,
      date: mealData.date || getTodayStr(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setLoggedMeals((prev) => [item, ...prev]);
    addNotification({
      type: 'meal',
      title: 'Meal Logged',
      message: `Added ${mealData.name || mealData.foodName} (${mealData.calories} kcal) to today's diet log.`,
      icon: 'Utensils',
    });
    return item;
  };

  const updateLoggedMeal = async (id, updatedData) => {
    try {
      const res = await nutritionService.updateMeal(id, updatedData);
      if (res?.data) {
        setLoggedMeals((prev) =>
          prev.map((m) => (m._id === id || m.id === id ? res.data : m))
        );
        refreshDashboard();
        return res.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend updateMeal failed, updating locally:', err);
    }

    setLoggedMeals((prev) =>
      prev.map((m) => (m.id === id || m._id === id ? { ...m, ...updatedData } : m))
    );
  };

  const deleteLoggedMeal = async (id) => {
    try {
      await nutritionService.deleteMeal(id);
      setLoggedMeals((prev) => prev.filter((m) => m.id !== id && m._id !== id));
      refreshDashboard();
      return;
    } catch (err) {
      console.warn('[FitnessContext] Backend deleteMeal failed, deleting locally:', err);
    }
    setLoggedMeals((prev) => prev.filter((m) => m.id !== id && m._id !== id));
  };

  // Goals Actions
  const addGoal = async (goalData) => {
    try {
      const res = await goalService.createGoal(goalData);
      if (res?.data) {
        setGoals((prev) => [res.data, ...prev]);
        addNotification({
          type: 'goal',
          title: 'New Goal Set!',
          message: `Target for ${goalData.title}: ${goalData.target || goalData.targetValue} ${goalData.unit}.`,
          icon: 'Target',
        });
        refreshDashboard();
        return res.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend createGoal failed, saving locally:', err);
    }

    const item = {
      ...goalData,
      id: `goal-${Date.now()}`,
      _id: `goal-${Date.now()}`,
      completed: false,
    };
    setGoals((prev) => [item, ...prev]);
    addNotification({
      type: 'goal',
      title: 'New Goal Set!',
      message: `Target for ${goalData.title}: ${goalData.target || goalData.targetValue} ${goalData.unit}.`,
      icon: 'Target',
    });
    return item;
  };

  const updateGoal = async (id, updatedData) => {
    try {
      const res = await goalService.updateGoal(id, updatedData);
      if (res?.data) {
        setGoals((prev) =>
          prev.map((g) => (g._id === id || g.id === id ? res.data : g))
        );
        refreshDashboard();
        return res.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend updateGoal failed, updating locally:', err);
    }

    setGoals((prev) =>
      prev.map((g) => (g.id === id || g._id === id ? { ...g, ...updatedData } : g))
    );
  };

  const updateGoalProgress = async (id, increment) => {
    try {
      const res = await goalService.updateGoal(id, { increment });
      if (res?.data) {
        setGoals((prev) =>
          prev.map((g) => (g._id === id || g.id === id ? res.data : g))
        );
        if (res.data.completed) {
          addNotification({
            type: 'milestone',
            title: `Goal Completed: ${res.data.title}! 🏆`,
            message: `Congratulations! You reached your target of ${res.data.targetValue || res.data.target} ${res.data.unit}!`,
            icon: 'Trophy',
          });
        }
        return res.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend updateGoalProgress failed, updating locally:', err);
    }

    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id && g._id !== id) return g;
        const newCurrent = Number(g.current || g.currentValue) + Number(increment);
        const targetVal = Number(g.target || g.targetValue);
        const isCompleted = newCurrent >= targetVal;
        if (isCompleted && !g.completed) {
          addNotification({
            type: 'milestone',
            title: `Goal Completed: ${g.title}! 🏆`,
            message: `Congratulations! You reached your target of ${targetVal} ${g.unit}!`,
            icon: 'Trophy',
          });
        }
        return {
          ...g,
          current: newCurrent,
          currentValue: newCurrent,
          completed: isCompleted,
        };
      })
    );
  };

  const deleteGoal = async (id) => {
    try {
      await goalService.deleteGoal(id);
      setGoals((prev) => prev.filter((g) => g.id !== id && g._id !== id));
      refreshDashboard();
      return;
    } catch (err) {
      console.warn('[FitnessContext] Backend deleteGoal failed, deleting locally:', err);
    }
    setGoals((prev) => prev.filter((g) => g.id !== id && g._id !== id));
  };

  // Schedule Actions
  const addSchedule = async (scheduleData) => {
    try {
      const res = await scheduleService.createSchedule(scheduleData);
      if (res?.data) {
        setSchedules((prev) => [res.data, ...prev]);
        addNotification({
          type: 'workout',
          title: 'Activity Scheduled',
          message: `${scheduleData.activityName || scheduleData.title} on ${scheduleData.date} at ${scheduleData.time}.`,
          icon: 'Calendar',
        });
        return res.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend createSchedule failed, saving locally:', err);
    }

    const item = {
      ...scheduleData,
      id: `sch-${Date.now()}`,
      _id: `sch-${Date.now()}`,
      completed: false,
    };
    setSchedules((prev) => [item, ...prev]);
    addNotification({
      type: 'workout',
      title: 'Activity Scheduled',
      message: `${scheduleData.activityName || scheduleData.title} on ${scheduleData.date} at ${scheduleData.time}.`,
      icon: 'Calendar',
    });
    return item;
  };

  const updateSchedule = async (id, updatedData) => {
    try {
      const res = await scheduleService.updateSchedule(id, updatedData);
      if (res?.data) {
        setSchedules((prev) =>
          prev.map((s) => (s._id === id || s.id === id ? res.data : s))
        );
        return res.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend updateSchedule failed, updating locally:', err);
    }

    setSchedules((prev) =>
      prev.map((s) => (s.id === id || s._id === id ? { ...s, ...updatedData } : s))
    );
  };

  const toggleScheduleCompleted = async (id) => {
    const targetSchedule = schedules.find((s) => s.id === id || s._id === id);
    const newCompleted = targetSchedule ? !targetSchedule.completed : true;

    try {
      const res = await scheduleService.updateSchedule(id, { completed: newCompleted });
      if (res?.data) {
        setSchedules((prev) =>
          prev.map((s) => (s._id === id || s.id === id ? res.data : s))
        );
        return;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend toggleScheduleCompleted failed, updating locally:', err);
    }

    setSchedules((prev) =>
      prev.map((s) => (s.id === id || s._id === id ? { ...s, completed: newCompleted } : s))
    );
  };

  const deleteSchedule = async (id) => {
    try {
      await scheduleService.deleteSchedule(id);
      setSchedules((prev) => prev.filter((s) => s.id !== id && s._id !== id));
      refreshDashboard();
      return;
    } catch (err) {
      console.warn('[FitnessContext] Backend deleteSchedule failed, deleting locally:', err);
    }
    setSchedules((prev) => prev.filter((s) => s.id !== id && s._id !== id));
  };

  // Progress Actions
  const addProgressRecord = async (recordData) => {
    try {
      const res = await progressService.createProgress(recordData);
      if (res?.data) {
        setProgressHistory((prev) =>
          [...prev, res.data].sort((a, b) => (a.date || '').localeCompare(b.date || ''))
        );
        addNotification({
          type: 'milestone',
          title: 'Progress Recorded!',
          message: `Logged new weight: ${recordData.weight} kg on ${recordData.date || 'today'}.`,
          icon: 'TrendingUp',
        });
        refreshDashboard();
        return res.data;
      }
    } catch (err) {
      console.warn('[FitnessContext] Backend createProgress failed, saving locally:', err);
    }

    const item = {
      ...recordData,
      id: `prog-${Date.now()}`,
      _id: `prog-${Date.now()}`,
      date: recordData.date || getTodayStr(),
    };
    setProgressHistory((prev) =>
      [...prev, item].sort((a, b) => (a.date || '').localeCompare(b.date || ''))
    );
    addNotification({
      type: 'milestone',
      title: 'Progress Recorded!',
      message: `Logged new weight: ${recordData.weight} kg on ${item.date}.`,
      icon: 'TrendingUp',
    });
    return item;
  };

  const deleteProgressRecord = async (id) => {
    try {
      await progressService.deleteProgress(id);
      setProgressHistory((prev) => prev.filter((p) => p.id !== id && p._id !== id));
      refreshDashboard();
      return;
    } catch (err) {
      console.warn('[FitnessContext] Backend deleteProgress failed, deleting locally:', err);
    }
    setProgressHistory((prev) => prev.filter((p) => p.id !== id && p._id !== id));
  };

  // Metrics Quick Actions (persisted to MongoDB per authenticated user)
  const logWater = async (amountMl = 250) => {
    const prev = metricsRef.current;
    const nextWater = Number(prev.water.current || 0) + Number(amountMl);
    const goal = Number(prev.water.goal || 3000);
    const pct = goal > 0 ? Math.round((nextWater / goal) * 100) : 0;

    const updated = {
      ...prev,
      water: {
        ...prev.water,
        current: nextWater,
        glasses: Math.round(nextWater / 250),
        trend: nextWater > 0 ? `${pct}% of daily target` : 'Start tracking your water intake',
      },
    };
    metricsRef.current = updated;
    setMetrics(updated);

    const token = localStorage.getItem('fitnexus_token');
    if (token) {
      try {
        await userService.updateProfile({
          dailyTracking: {
            date: getTodayStr(),
            steps: updated.steps.current,
            waterMl: nextWater,
          },
        });
        refreshDashboard();
      } catch (err) {
        console.warn('[FitnessContext] Failed to persist water intake:', err.message);
      }
    }
  };

  const logSteps = async (count = 500) => {
    const prev = metricsRef.current;
    const nextSteps = Number(prev.steps.current || 0) + Number(count);
    const goal = Number(prev.steps.goal || 10000);
    const pct = goal > 0 ? Math.round((nextSteps / goal) * 100) : 0;

    const updated = {
      ...prev,
      steps: {
        ...prev.steps,
        current: nextSteps,
        caloriesBurned: Math.round(nextSteps * 0.045),
        distanceKm: Number((nextSteps * 0.00075).toFixed(2)),
        trend: nextSteps > 0 ? `${pct}% of daily target` : '0% of daily target',
      },
    };
    metricsRef.current = updated;
    setMetrics(updated);

    const token = localStorage.getItem('fitnexus_token');
    if (token) {
      try {
        await userService.updateProfile({
          dailyTracking: {
            date: getTodayStr(),
            steps: nextSteps,
            waterMl: updated.water.current,
          },
        });
        refreshDashboard();
      } catch (err) {
        console.warn('[FitnessContext] Failed to persist steps:', err.message);
      }
    }
  };

  // Notifications Actions
  const addNotification = async (notif) => {
    try {
      const res = await notificationService.createNotification(notif);
      if (res?.data) {
        setNotifications((prev) => [res.data, ...prev]);
        return;
      }
    } catch (err) {
      // Fallback local
    }

    const item = {
      ...notif,
      id: `notif-${Date.now()}`,
      _id: `notif-${Date.now()}`,
      timestamp: 'Just now',
      read: false,
    };
    setNotifications((prev) => [item, ...prev]);
  };

  const markAsRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
    } catch (err) {
      // Ignore
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === id || n._id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
    } catch (err) {
      // Ignore
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const deleteNotification = async (id) => {
    try {
      await notificationService.deleteNotification(id);
    } catch (err) {
      // Ignore
    }
    setNotifications((prev) => prev.filter((n) => n.id !== id && n._id !== id));
  };

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  return (
    <FitnessContext.Provider
      value={{
        // Workouts
        workouts,
        toggleFavoriteWorkout,
        addWorkoutToCatalog,
        userWorkouts,
        addUserWorkout,
        updateUserWorkout,
        deleteUserWorkout,

        // Nutrition
        foodCatalog,
        loggedMeals,
        addLoggedMeal,
        updateLoggedMeal,
        deleteLoggedMeal,
        nutritionTotals,
        nutritionGoals,
        setNutritionGoals,

        // Goals
        goals,
        addGoal,
        updateGoal,
        updateGoalProgress,
        deleteGoal,

        // Schedules
        schedules,
        addSchedule,
        updateSchedule,
        toggleScheduleCompleted,
        deleteSchedule,

        // Progress
        progressHistory,
        addProgressRecord,
        deleteProgressRecord,

        // Metrics
        metrics,
        logWater,
        logSteps,

        // Notifications
        notifications,
        unreadNotificationsCount,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        addNotification,

        // Modals / Interactive Active Sessions
        selectedWorkout,
        setSelectedWorkout,
        selectedMeal,
        setSelectedMeal,
        activeSession,
        setActiveSession,

        // Data refresh
        dashboardData,
        refreshDashboard,
        fetchBackendData,
        isDataLoading,
      }}
    >
      {children}
    </FitnessContext.Provider>
  );
};

export const useFitness = () => {
  const context = useContext(FitnessContext);
  if (!context) {
    throw new Error('useFitness must be used within a FitnessProvider');
  }
  return context;
};
