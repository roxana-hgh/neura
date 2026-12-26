-- Demo data for one user, so every dashboard section (timeline, habits, goals, lists...) has something to show.
-- 1. Set the account's email in `target_email` below.  2. Paste the whole file into the Neon SQL editor (or psql) and run it once.
-- Runs once per user: it stops if a "Website launch" list already exists for that account.
-- Times are relative to today in Asia/Tehran; change the zone in the two functions below if needed.

CREATE OR REPLACE FUNCTION pg_temp.d(n int) RETURNS timestamp LANGUAGE sql AS $$
  -- a calendar day, stored as 00:00 UTC of the local date
  SELECT ((now() AT TIME ZONE 'Asia/Tehran')::date + n)::timestamp
$$;

CREATE OR REPLACE FUNCTION pg_temp.at(n int, h int, m int DEFAULT 0) RETURNS timestamp LANGUAGE sql AS $$
  -- a local wall-clock time n days from today, as UTC
  SELECT ((((now() AT TIME ZONE 'Asia/Tehran')::date + n)::timestamp + make_interval(hours => h, mins => m))
          AT TIME ZONE 'Asia/Tehran') AT TIME ZONE 'UTC'
$$;

DO $$
DECLARE
  target_email text := 'haghgooroxana@gmail.com';  -- <- the account to fill
  uid  text;
  tz   text := 'Asia/Tehran';
  t_bills text; t_home text; t_call text; t_meal text;
  l_web text := gen_random_uuid()::text;
  l_personal text := gen_random_uuid()::text;
  l_study text := gen_random_uuid()::text;
  g_launch text := gen_random_uuid()::text;
  task_id text;
  h_id text;
  s_groc text := gen_random_uuid()::text;
  s_home text := gen_random_uuid()::text;
BEGIN
  SELECT id INTO uid FROM "User" WHERE email = target_email;
  IF uid IS NULL THEN
    RAISE EXCEPTION 'No user with email %. Existing: %', target_email, (SELECT string_agg(email, ', ') FROM "User");
  END IF;
  IF EXISTS (SELECT 1 FROM "TaskList" WHERE "userId" = uid AND name = 'Website launch') THEN
    RAISE EXCEPTION 'Already seeded (a Website launch list exists)';
  END IF;

  -- tags
  INSERT INTO "TaskTag" (id, name, color, "userId") VALUES
    (gen_random_uuid()::text, 'Bills', 'green', uid), (gen_random_uuid()::text, 'Home', 'orange', uid),
    (gen_random_uuid()::text, 'Call', 'blue', uid), (gen_random_uuid()::text, 'Meal', 'yellow', uid)
  ON CONFLICT ("userId", name) DO NOTHING;
  SELECT id INTO t_bills FROM "TaskTag" WHERE "userId" = uid AND name = 'Bills';
  SELECT id INTO t_home  FROM "TaskTag" WHERE "userId" = uid AND name = 'Home';
  SELECT id INTO t_call  FROM "TaskTag" WHERE "userId" = uid AND name = 'Call';
  SELECT id INTO t_meal  FROM "TaskTag" WHERE "userId" = uid AND name = 'Meal';

  -- lists
  INSERT INTO "TaskList" (id, name, color, description, "userId", "updatedAt") VALUES
    (l_web, 'Website launch', 'blue', 'New marketing site, live by the end of the month', uid, now()),
    (l_personal, 'Personal', 'green', NULL, uid, now()),
    (l_study, 'Spanish course', 'purple', NULL, uid, now());

  -- goals
  INSERT INTO "Goal" (id, "userId", title, color, period, metric, "startDate", "endDate", "successCriteria", "updatedAt")
    VALUES (g_launch, uid, 'Launch the new website', 'blue', 'monthly', 'task', pg_temp.d(-12), pg_temp.d(18), 'Site live with pricing and blog', now());
  INSERT INTO "Goal" (id, "userId", title, color, period, metric, "startDate", "endDate", "startValue", "targetValue", "currentValue", unit, "updatedAt") VALUES
    (gen_random_uuid()::text, uid, 'Read 12 books this year', 'purple', 'yearly', 'numeric', pg_temp.d(-340), pg_temp.d(24), 0, 12, 9, 'books', now()),
    (gen_random_uuid()::text, uid, 'Run 50 km this month', 'orange', 'monthly', 'numeric', pg_temp.d(-8), pg_temp.d(21), 0, 50, 14, 'km', now());
  INSERT INTO "Goal" (id, "userId", title, color, period, metric, "startDate", "endDate", "currentValue", "updatedAt")
    VALUES (gen_random_uuid()::text, uid, 'Finish Spanish A2', 'green', 'quarterly', 'manual', pg_temp.d(-60), pg_temp.d(-2), 70, now());

  -- tasks: (title, priority, due day offset or NULL, due time, completed, list, goal, tag)
  CREATE TEMP TABLE seed_tasks (id text DEFAULT gen_random_uuid()::text, title text, priority text, due int, due_time text, done boolean, list text, goal text, tag text) ON COMMIT DROP;
  INSERT INTO seed_tasks (title, priority, due, due_time, done, list, goal, tag) VALUES
    -- today
    ('Review the launch checklist',           'high',   0, NULL,    false, l_web, g_launch, NULL),
    ('Send invoice to Northwind',             'medium', 0, '11:00', false, l_web, NULL, NULL),
    ('Fix the pricing page layout on mobile', 'high',   0, '16:30', false, l_web, g_launch, NULL),
    ('Spanish lesson 14',                     'low',    0, NULL,    false, l_study, NULL, NULL),
    ('Write release notes',                   'low',    0, NULL,    true,  l_web, g_launch, NULL),
    ('Reply to Sara about the logo',          'medium', 0, NULL,    true,  NULL, NULL, NULL),
    ('Call mom',                              'medium', 0, '20:00', false, l_personal, NULL, t_call),
    -- overdue
    ('Update the portfolio page',             'medium', -1, NULL,   false, l_web, NULL, NULL),
    ('Book a dentist check-up',               'low',    -3, NULL,   false, l_personal, NULL, NULL),
    ('Pay the internet bill',                 'high',   -1, NULL,   false, NULL, NULL, t_bills),
    -- the coming days
    ('Prepare the investor deck',             'high',   2, NULL,    false, NULL, NULL, NULL),
    ('Retro notes for the team',              'medium', 1, '10:00', false, l_web, NULL, NULL),
    ('Renew the domain',                      'medium', 3, NULL,    false, l_web, g_launch, NULL),
    ('Spanish quiz',                          'high',   4, '18:00', false, l_study, NULL, NULL),
    ('Write the first blog post',             'medium', 5, NULL,    false, l_web, g_launch, NULL),
    -- life admin
    ('Pay the electricity bill',              'medium', 1, NULL,    false, NULL, NULL, t_bills),
    ('Clean the kitchen',                     'low',    NULL, NULL, false, NULL, NULL, t_home),
    ('Plan meals for the week',               'medium', 2, NULL,    false, NULL, NULL, t_meal),
    -- done earlier this week
    ('Set up analytics',                      'medium', -1, NULL,   true,  l_web, NULL, NULL),
    ('Draft the homepage copy',               'medium', -2, NULL,   true,  l_web, NULL, NULL),
    ('Choose the font pair',                  'medium', -3, NULL,   true,  l_web, NULL, NULL),
    ('Order the new chair',                   'medium', -4, NULL,   true,  l_personal, NULL, NULL);


  INSERT INTO "Task" (id, title, priority, "dueDate", "dueTime", completed, "completedAt", "userId", "listId", "goalId", "updatedAt")
  SELECT s.id, s.title, s.priority,
         CASE WHEN s.due IS NULL THEN NULL ELSE pg_temp.d(s.due) END,
         s.due_time, s.done, CASE WHEN s.done THEN pg_temp.at(LEAST(COALESCE(s.due, 0), 0), 9, 40) END,
         uid, s.list, s.goal, now()
  FROM seed_tasks s;

  INSERT INTO "_TaskToTaskTag" ("A", "B")
  SELECT s.id, s.tag FROM seed_tasks s WHERE s.tag IS NOT NULL;

  SELECT id INTO task_id FROM seed_tasks WHERE title = 'Review the launch checklist';
  INSERT INTO "SubTask" (id, title, completed, "taskId") VALUES
    (gen_random_uuid()::text, 'Forms', true, task_id),
    (gen_random_uuid()::text, 'SEO tags', false, task_id),
    (gen_random_uuid()::text, '404 page', false, task_id);

  -- events
  INSERT INTO "Event" (id, "userId", title, location, color, "allDay", "startAt", "endAt", "timeZone", repeat, weekdays, "remindMinutes", "updatedAt") VALUES
    (gen_random_uuid()::text, uid, 'Team stand-up', NULL, 'blue', false, pg_temp.at(0, 9, 30), pg_temp.at(0, 9, 45), tz, 'weekly', '{0,1,2,3,6}', NULL, now()),
    (gen_random_uuid()::text, uid, 'Lunch with Alex', 'Café Lamiz', 'green', false, pg_temp.at(0, 13), pg_temp.at(0, 14), tz, 'none', '{}', NULL, now()),
    (gen_random_uuid()::text, uid, 'Design review', 'Meeting room 2', 'purple', false, pg_temp.at(0, 15), pg_temp.at(0, 16), tz, 'none', '{}', NULL, now()),
    (gen_random_uuid()::text, uid, 'Gym', NULL, 'orange', false, pg_temp.at(0, 18, 30), pg_temp.at(0, 19, 30), tz, 'none', '{}', NULL, now()),
    (gen_random_uuid()::text, uid, 'Dentist', 'Dr. Karimi''s clinic', 'red', false, pg_temp.at(1, 10), pg_temp.at(1, 10, 45), tz, 'none', '{}', NULL, now()),
    (gen_random_uuid()::text, uid, 'Ali''s birthday', NULL, 'pink', true, pg_temp.at(2, 0), pg_temp.at(3, 0), tz, 'none', '{}', NULL, now()),
    (gen_random_uuid()::text, uid, 'Interview: frontend developer', NULL, 'purple', false, pg_temp.at(4, 14), pg_temp.at(4, 15), tz, 'none', '{}', NULL, now()),
    (gen_random_uuid()::text, uid, 'Movie night', 'Home', 'yellow', false, pg_temp.at(5, 20), pg_temp.at(5, 22, 30), tz, 'none', '{}', NULL, now());

  -- reminders
  INSERT INTO "Reminder" (id, "userId", title, "startAt", "scheduledAt", "nextAt", "timeZone", repeat, weekdays, "updatedAt") VALUES
    (gen_random_uuid()::text, uid, 'Water the plants', pg_temp.at(0, 8), pg_temp.at(0, 8), pg_temp.at(0, 8), tz, 'none', '{}', now()),
    (gen_random_uuid()::text, uid, 'Take vitamins', pg_temp.at(-10, 21), pg_temp.at(0, 21), pg_temp.at(0, 21), tz, 'daily', '{}', now()),
    (gen_random_uuid()::text, uid, 'Pay rent', pg_temp.at(-27, 10), pg_temp.at(3, 10), pg_temp.at(3, 10), tz, 'monthly', '{}', now()),
    (gen_random_uuid()::text, uid, 'Pick up the dry cleaning', pg_temp.at(1, 17, 30), pg_temp.at(1, 17, 30), pg_temp.at(1, 17, 30), tz, 'none', '{}', now());

  -- habits, each with the days (back from today) it was done
  h_id := gen_random_uuid()::text;
  INSERT INTO "Habit" (id, title, color, "startDate", "userId", "updatedAt") VALUES (h_id, 'Read 20 minutes', '#3b82f6', pg_temp.d(-28), uid, now());
  INSERT INTO "HabitEntry" (id, date, "habitId") SELECT gen_random_uuid()::text, pg_temp.d(-n), h_id FROM unnest('{0,1,2,4,5,7,8,9,11,12,14,15,16,18,19,21,22,23,25,26}'::int[]) n;

  h_id := gen_random_uuid()::text;
  INSERT INTO "Habit" (id, title, color, "startDate", "userId", "updatedAt") VALUES (h_id, 'Work out', '#f97316', pg_temp.d(-28), uid, now());
  INSERT INTO "HabitEntry" (id, date, "habitId") SELECT gen_random_uuid()::text, pg_temp.d(-n), h_id FROM unnest('{1,3,5,8,10,12,15,17,19,22,24,26}'::int[]) n;

  h_id := gen_random_uuid()::text;
  INSERT INTO "Habit" (id, title, color, "startDate", "userId", "updatedAt") VALUES (h_id, 'Drink 8 glasses of water', '#0ea5e9', pg_temp.d(-28), uid, now());
  INSERT INTO "HabitEntry" (id, date, "habitId") SELECT gen_random_uuid()::text, pg_temp.d(-n), h_id FROM unnest('{0,1,2,3,4,6,7,9,10,11,13,14,16,17,18,20,21,23,24,25}'::int[]) n;

  h_id := gen_random_uuid()::text;
  INSERT INTO "Habit" (id, title, color, "startDate", "userId", "updatedAt") VALUES (h_id, 'Meditate', '#14b8a6', pg_temp.d(-28), uid, now());
  INSERT INTO "HabitEntry" (id, date, "habitId") SELECT gen_random_uuid()::text, pg_temp.d(-n), h_id FROM unnest('{2,3,6,7,10,13,14,20,27}'::int[]) n;

  -- focus sessions, the past week
  INSERT INTO "FocusSession" (id, name, tag, duration, "startTime", "endTime", "userId", "updatedAt")
  SELECT gen_random_uuid()::text, f.name, f.tag::"FocusSessionTag", f.mins * 60, pg_temp.at(f.d, f.h), pg_temp.at(f.d, f.h, f.mins), uid, now()
  FROM (VALUES
    (0, 9, 50, 'Landing page copy', 'work'), (0, 7, 25, 'Spanish vocab', 'study'),
    (-1, 10, 90, 'Pricing page', 'work'), (-1, 15, 45, 'Code review', 'work'),
    (-2, 9, 60, 'Blog outline', 'work'), (-3, 11, 30, 'Spanish grammar', 'study'),
    (-3, 16, 75, 'Analytics setup', 'work'), (-4, 10, 50, 'Investor deck', 'work'), (-5, 20, 40, 'Reading', 'personal')
  ) AS f(d, h, mins, name, tag);

  -- shopping
  INSERT INTO "ShoppingList" (id, "userId", name, color, position, "updatedAt") VALUES
    (s_groc, uid, 'Groceries', 'green', 0, now()), (s_home, uid, 'Home', 'orange', 1, now());
  INSERT INTO "ShoppingItem" (id, "userId", "listId", name, quantity, unit, category, checked, "checkedAt", position, "updatedAt")
  SELECT gen_random_uuid()::text, uid, i.list, i.name, i.qty, i.unit, i.cat, i.checked, CASE WHEN i.checked THEN pg_temp.at(0, 9) END, i.pos, now()
  FROM (VALUES
    (s_groc, 'Milk', 2::float8, 'l', 'Dairy', false, 0), (s_groc, 'Eggs', 12, 'pcs', 'Dairy', true, 1),
    (s_groc, 'Apples', 1, 'kg', 'Fruit', false, 2), (s_groc, 'Bread', 1, NULL, 'Bakery', false, 3),
    (s_groc, 'Coffee beans', 1, 'pack', NULL, true, 4), (s_groc, 'Spinach', NULL, NULL, 'Vegetables', false, 5),
    (s_home, 'Light bulbs', 4, 'pcs', NULL, false, 6), (s_home, 'Dish soap', 1, NULL, NULL, false, 7)
  ) AS i(list, name, qty, unit, cat, checked, pos);

  -- "These days"
  INSERT INTO "Intention" (id, "userId", title, "updatedAt") VALUES
    (gen_random_uuid()::text, uid, 'Ship the new website', now()),
    (gen_random_uuid()::text, uid, 'Sleep before midnight', now()),
    (gen_random_uuid()::text, uid, 'Run three times a week', now());

  RAISE NOTICE 'Seeded the dashboard for %', target_email;
END $$;
