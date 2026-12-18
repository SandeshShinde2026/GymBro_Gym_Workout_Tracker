import { Paths, File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getDatabase } from '@/database/sqlite/client';
import { nowUTCISO } from '@/utils/dates';

export async function exportUserWorkoutData(userId: string): Promise<string> {
  const db = await getDatabase();

  const [profile, customExercises, sessions, workoutExercises, sets, prs, templates, weeklyPlanDays, weeklyPlanExercises, goals, bodyWeight] =
    await Promise.all([
      db.getFirstAsync(`SELECT * FROM users WHERE id = ?`, [userId]),
      db.getAllAsync(`SELECT * FROM exercises WHERE user_id = ? AND is_custom = 1`, [userId]),
      db.getAllAsync(`SELECT * FROM workout_sessions WHERE user_id = ?`, [userId]),
      db.getAllAsync(
        `SELECT we.* FROM workout_exercises we
         JOIN workout_sessions ws ON ws.id = we.workout_session_id
         WHERE ws.user_id = ?`,
        [userId]
      ),
      db.getAllAsync(
        `SELECT s.* FROM workout_sets s
         JOIN workout_exercises we ON we.id = s.workout_exercise_id
         JOIN workout_sessions ws ON ws.id = we.workout_session_id
         WHERE ws.user_id = ?`,
        [userId]
      ),
      db.getAllAsync(`SELECT * FROM personal_records WHERE user_id = ?`, [userId]),
      db.getAllAsync(`SELECT * FROM workout_templates WHERE user_id = ?`, [userId]),
      db.getAllAsync(`SELECT * FROM weekly_plan_days WHERE user_id = ? ORDER BY day_of_week ASC`, [userId]),
      db.getAllAsync(
        `SELECT wpe.* FROM weekly_plan_exercises wpe
         JOIN weekly_plan_days wpd ON wpd.id = wpe.weekly_plan_day_id
         WHERE wpd.user_id = ?`,
        [userId]
      ),
      db.getAllAsync(`SELECT * FROM fitness_goals WHERE user_id = ?`, [userId]),
      db.getAllAsync(`SELECT * FROM body_weight_entries WHERE user_id = ?`, [userId]),
    ]);

  const payload = {
    exportedAt: nowUTCISO(),
    app: 'GymBro',
    profile,
    customExercises,
    workoutSessions: sessions,
    workoutExercises,
    workoutSets: sets,
    personalRecords: prs,
    workoutTemplates: templates,
    weeklyPlanDays,
    weeklyPlanExercises,
    fitnessGoals: goals,
    bodyWeightEntries: bodyWeight,
  };

  const dateTag = nowUTCISO().slice(0, 10);
  const file = new File(Paths.document, `gymbro-export-${dateTag}.json`);
  file.write(JSON.stringify(payload, null, 2));

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export GymBro Data',
    });
  }

  return file.uri;
}
