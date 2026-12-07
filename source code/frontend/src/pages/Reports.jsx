import React, { useState, useMemo } from 'react';
import {
  FileText,
  Download,
  Printer,
  Calendar,
  Dumbbell,
  Utensils,
  TrendingDown,
  Clock,
  Flame,
  Award,
  Sparkles
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line
} from 'recharts';

import { useFitness } from '../context/FitnessContext';
import { useAuth } from '../context/AuthContext';
import { exportToCSV, triggerPrint } from '../utils/exportUtils';
import { reportService } from '../services/reportService';
import { Button } from '../components/common/Button';

export const Reports = () => {
  const { user } = useAuth();
  const {
    userWorkouts,
    loggedMeals,
    progressHistory,
    nutritionTotals
  } = useFitness();

  const [dateRange, setDateRange] = useState('30days'); // '7days' | '30days' | 'thisMonth' | 'thisYear'

  // Real user calculations
  const totalWorkouts = userWorkouts.length;
  const totalMinutes = userWorkouts.reduce((a, b) => a + Number(b.duration || 0), 0);
  const totalWorkoutHours = Number((totalMinutes / 60).toFixed(1));
  const avgSessionMinutes = totalWorkouts > 0 ? Math.round(totalMinutes / totalWorkouts) : 0;
  const totalCaloriesBurned = totalMinutes * 8;

  const sortedProgress = useMemo(
    () => [...progressHistory].sort((a, b) => (a.date || '').localeCompare(b.date || '')),
    [progressHistory]
  );
  const latestWeight =
    sortedProgress.length > 0
      ? sortedProgress[sortedProgress.length - 1].weight
      : (user?.weight ?? null);
  const startingWeight =
    sortedProgress.length > 0
      ? (user?.startingWeight ?? sortedProgress[0].weight)
      : (user?.startingWeight ?? user?.weight ?? null);
  const weightDelta =
    latestWeight !== null && startingWeight !== null
      ? Number((latestWeight - startingWeight).toFixed(1))
      : null;

  const categoryBreakdown = useMemo(() => {
    if (userWorkouts.length === 0) return [];
    const map = {};
    userWorkouts.forEach((w) => {
      const cat = w.category || 'Gym';
      map[cat] = (map[cat] || 0) + 1;
    });
    const fillClasses = ['teal', 'blue', 'orange', 'pink'];
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count], idx) => ({
        name,
        count,
        pct: Math.round((count / userWorkouts.length) * 100),
        fillClass: fillClasses[idx % fillClasses.length],
      }));
  }, [userWorkouts]);

  const mealAverages = useMemo(() => {
    if (loggedMeals.length === 0) {
      return { avgProtein: 0, avgCarbs: 0, avgFats: 0, avgCalories: 0 };
    }
    const daySet = new Set(loggedMeals.map((m) => m.date || 'today'));
    const days = daySet.size || 1;
    const sum = loggedMeals.reduce(
      (acc, m) => ({
        protein: acc.protein + Number(m.protein || 0),
        carbs: acc.carbs + Number(m.carbohydrates || m.carbs || 0),
        fats: acc.fats + Number(m.fats || 0),
        calories: acc.calories + Number(m.calories || 0),
      }),
      { protein: 0, carbs: 0, fats: 0, calories: 0 }
    );
    return {
      avgProtein: Math.round(sum.protein / days),
      avgCarbs: Math.round(sum.carbs / days),
      avgFats: Math.round(sum.fats / days),
      avgCalories: Math.round(sum.calories / days),
    };
  }, [loggedMeals]);

  // Handle Export CSV
  const handleExportCSV = async () => {
    try {
      await reportService.downloadWorkoutsCSV();
    } catch (err) {
      // Fallback to client-side CSV export
      const exportData = userWorkouts.map((w) => ({
        Date: w.date,
        WorkoutName: w.workoutName,
        Exercise: w.exerciseName,
        Category: w.category,
        Sets: w.sets,
        Reps: w.reps,
        WeightKg: w.weight,
        DurationMins: w.duration,
        Notes: w.notes,
      }));
      exportToCSV(exportData, `fitnexus-workout-report-${new Date().toISOString().split('T')[0]}.csv`);
    }
  };

  const handleExportNutritionCSV = async () => {
    try {
      await reportService.downloadNutritionCSV();
    } catch (err) {
      const mealData = loggedMeals.map((m) => ({
        MealName: m.name || m.foodName,
        Category: m.mealType,
        Calories: m.calories,
        ProteinGrams: m.protein,
        CarbsGrams: m.carbohydrates || m.carbs,
        FatsGrams: m.fats,
        Portion: m.quantity,
      }));
      exportToCSV(mealData, `fitnexus-nutrition-report-${new Date().toISOString().split('T')[0]}.csv`);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Performance & Wellness Reports</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Generate and export consolidated summaries for workouts, nutrition compliance, and body composition.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Button variant="secondary" icon={Printer} onClick={triggerPrint}>
            Print / Save PDF
          </Button>
          <Button variant="primary" icon={Download} onClick={handleExportCSV}>
            Export Workout CSV
          </Button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div
        className="glass-card"
        style={{
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          <Calendar size={18} color="var(--primary-teal)" />
          <span>Reporting Timeline Filter:</span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className={`btn btn-sm ${dateRange === '7days' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setDateRange('7days')}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            className={`btn btn-sm ${dateRange === '30days' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setDateRange('30days')}
          >
            Last 30 Days
          </button>
          <button
            type="button"
            className={`btn btn-sm ${dateRange === 'thisMonth' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setDateRange('thisMonth')}
          >
            This Month
          </button>
          <button
            type="button"
            className={`btn btn-sm ${dateRange === 'thisYear' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setDateRange('thisYear')}
          >
            This Year
          </button>
        </div>
      </div>

      {/* Executive Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '18px'
        }}
      >
        <div className="summary-card">
          <div className="summary-card-left">
            <div style={{ padding: '10px', borderRadius: 'var(--radius-md)', background: 'rgba(22, 184, 176, 0.15)', color: 'var(--primary-teal)' }}>
              <Dumbbell size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Workouts Completed</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>{totalWorkouts}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--primary-teal)' }}>
                {totalWorkouts > 0 ? 'Logged sessions' : 'No workouts yet'}
              </div>
            </div>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-card-left">
            <div style={{ padding: '10px', borderRadius: 'var(--radius-md)', background: 'rgba(56, 189, 248, 0.15)', color: 'var(--color-sky)' }}>
              <Clock size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Total Training Time</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>{totalWorkoutHours} hrs</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-sky)' }}>Average {avgSessionMinutes} min/session</div>
            </div>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-card-left">
            <div style={{ padding: '10px', borderRadius: 'var(--radius-md)', background: 'rgba(251, 146, 60, 0.15)', color: 'var(--color-orange)' }}>
              <Flame size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Estimated Burn</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>{totalCaloriesBurned.toLocaleString()} kcal</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-orange)' }}>
                {totalCaloriesBurned > 0 ? 'From logged training' : 'No activity burned yet'}
              </div>
            </div>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-card-left">
            <div style={{ padding: '10px', borderRadius: 'var(--radius-md)', background: 'rgba(16, 185, 129, 0.15)', color: '#34D399' }}>
              <TrendingDown size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Weight Change</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: weightDelta !== null ? '#34D399' : 'var(--text-muted)' }}>
                {weightDelta !== null ? `${weightDelta > 0 ? '+' : ''}${weightDelta} kg` : 'No data'}
              </div>
              <div style={{ fontSize: '0.72rem', color: weightDelta !== null ? '#34D399' : 'var(--text-muted)' }}>
                {latestWeight !== null ? `Current: ${latestWeight} kg` : 'No progress data available'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Section: Workout & Nutrition Summaries */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
        {/* Workout Discipline Breakdown */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Training Category Performance</h3>
            <span className="badge badge-teal">
              {totalWorkouts > 0 ? `${totalWorkouts} Sessions` : 'No Data'}
            </span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div
              style={{
                padding: '28px 16px',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '0.85rem',
                background: 'var(--bg-card-secondary)',
                borderRadius: 'var(--radius-md)',
                border: '1px dashed var(--border-color)'
              }}
            >
              No workout activity recorded yet. Log workouts to view category breakdown.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {categoryBreakdown.map((cat) => (
                <div key={cat.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                    <span>{cat.name}</span>
                    <strong>{cat.count} session{cat.count === 1 ? '' : 's'} ({cat.pct}%)</strong>
                  </div>
                  <div className="progress-track" style={{ height: '6px' }}>
                    <div className={`progress-fill ${cat.fillClass}`} style={{ width: `${cat.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Nutrition Adherence Summary */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Nutrition & Macronutrient Report</h3>
              <Button variant="outline" size="sm" icon={Download} onClick={handleExportNutritionCSV}>
                Diet CSV
              </Button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', textAlign: 'center', marginBottom: '18px' }}>
              <div style={{ background: 'var(--bg-card-secondary)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Avg Daily Protein</span>
                <strong style={{ display: 'block', fontSize: '1.1rem', color: 'var(--primary-teal)' }}>{mealAverages.avgProtein}g</strong>
              </div>
              <div style={{ background: 'var(--bg-card-secondary)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Avg Daily Carbs</span>
                <strong style={{ display: 'block', fontSize: '1.1rem', color: 'var(--color-sky)' }}>{mealAverages.avgCarbs}g</strong>
              </div>
              <div style={{ background: 'var(--bg-card-secondary)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Avg Daily Fats</span>
                <strong style={{ display: 'block', fontSize: '1.1rem', color: 'var(--color-pink)' }}>{mealAverages.avgFats}g</strong>
              </div>
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {loggedMeals.length > 0
                ? `Average daily caloric intake across logged days is ${mealAverages.avgCalories.toLocaleString()} kcal (${loggedMeals.length} meal record${loggedMeals.length === 1 ? '' : 's'}).`
                : 'No meals recorded yet. Log your meals in Diet Plan to generate nutrition analytics.'}
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '14px', marginTop: '16px' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Total Meals Recorded</span>
            <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--primary-teal)' }}>{loggedMeals.length} entries</span>
          </div>
        </div>
      </div>
    </div>
  );
};
