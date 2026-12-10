/**
 * Local demo data for one user. Re-runnable: it first deletes that user's app data
 * (not the account or sessions), then inserts a fresh set dated around today.
 *
 *   npm run db:seed                      # default user below
 *   SEED_USER_ID=<id> npm run db:seed    # another user
 *
 * Refuses to run unless DATABASE_URL points at localhost.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const USER_ID = process.env.SEED_USER_ID ?? "ChiCgz1rUTUck2MAGfVpGujsPIV6WLDa";
const TZ = "Asia/Tehran"; // UTC+3:30, no DST
const TZ_OFFSET_MIN = 210;

// ---- date helpers -----------------------------------------------------------

const todayKey = new Date(Date.now() + TZ_OFFSET_MIN * 60_000).toISOString().slice(0, 10);

/** "yyyy-MM-dd" `offset` days from today (Tehran). */
const key = (offset: number) => {
  const d = new Date(`${todayKey}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};
/** Calendar day as stored by the API: 00:00 UTC of the key. */
const day = (offset: number) => new Date(`${key(offset)}T00:00:00.000Z`);
/** A Tehran wall-clock time as a UTC instant. */
const at = (offset: number, hhmm: string) =>
  new Date(new Date(`${key(offset)}T${hhmm}:00.000Z`).getTime() - TZ_OFFSET_MIN * 60_000);
const minutes = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);

// ---- seed -------------------------------------------------------------------

async function wipe(userId: string) {
  const where = { userId };
  // Order matters only where a delete would otherwise be blocked; most relations cascade or set null.
  await prisma.brainstorm.deleteMany({ where });
  await prisma.reminder.deleteMany({ where });
  await prisma.shoppingItem.deleteMany({ where });
  await prisma.shoppingList.deleteMany({ where });
  await prisma.note.deleteMany({ where });
  await prisma.noteFolder.deleteMany({ where });
  await prisma.task.deleteMany({ where });
  await prisma.taskTag.deleteMany({ where });
  await prisma.taskList.deleteMany({ where });
  await prisma.goal.deleteMany({ where: { userId, parentId: { not: null } } });
  await prisma.goal.deleteMany({ where });
  await prisma.habit.deleteMany({ where });
  await prisma.event.deleteMany({ where });
  await prisma.focusSession.deleteMany({ where });
  await prisma.intention.deleteMany({ where });
}

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
    throw new Error("Refusing to seed: DATABASE_URL is not a localhost database.");
  }

  const user = await prisma.user.findUnique({ where: { id: USER_ID } });
  if (!user) throw new Error(`User ${USER_ID} not found. Sign up first, then run the seed.`);

  console.log(`Seeding for ${user.name} (${USER_ID}), today = ${todayKey} ${TZ}`);
  await wipe(USER_ID);
  const userId = USER_ID;

  // Settings
  await prisma.notificationSettings.upsert({
    where: { userId },
    create: { userId, timeZone: TZ },
    update: { timeZone: TZ },
  });

  // Intentions
  await prisma.intention.createMany({
    data: ["Ship Neura v1", "Move every day", "Sleep by midnight"].map((title) => ({ userId, title })),
  });

  // Tags
  const tagData = [
    ["Work", "blue"],
    ["Personal", "green"],
    ["Bills", "red"],
    ["Read later", "purple"],
    ["Meal", "orange"],
    ["Call", "yellow"],
  ] as const;
  const tags: Record<string, string> = {};
  for (const [name, color] of tagData) {
    tags[name] = (await prisma.taskTag.create({ data: { userId, name, color } })).id;
  }
  const tag = (...names: string[]) => ({ connect: names.map((n) => ({ id: tags[n] })) });

  // Lists
  const work = await prisma.taskList.create({
    data: { userId, name: "Neura", color: "blue", description: "Everything for the Neura project" },
  });
  const home = await prisma.taskList.create({ data: { userId, name: "Home", color: "green" } });
  const learning = await prisma.taskList.create({
    data: { userId, name: "Learning", color: "purple", description: "Books and courses" },
  });

  // Goals
  const launch = await prisma.goal.create({
    data: {
      userId,
      title: "Launch Neura v1",
      successCriteria: "Live on Render with 10 real users",
      category: "Work",
      color: "blue",
      period: "quarterly",
      startDate: day(-30),
      endDate: day(60),
      metric: "milestone",
      logs: { create: { type: "created" } },
    },
  });
  const sub1 = await prisma.goal.create({
    data: {
      userId,
      parentId: launch.id,
      title: "Landing page",
      color: "blue",
      period: "monthly",
      startDate: day(-30),
      endDate: day(0),
      metric: "manual",
      currentValue: 100,
      status: "completed",
      completedAt: day(-2),
      position: 0,
    },
  });
  const sub2 = await prisma.goal.create({
    data: {
      userId,
      parentId: launch.id,
      title: "Deploy and monitoring",
      color: "blue",
      period: "monthly",
      startDate: day(-5),
      endDate: day(25),
      metric: "task",
      position: 1,
    },
  });
  const reading = await prisma.goal.create({
    data: {
      userId,
      title: "Read 12 books",
      category: "Learning",
      color: "purple",
      period: "yearly",
      startDate: new Date(`${todayKey.slice(0, 4)}-01-01T00:00:00.000Z`),
      endDate: new Date(`${todayKey.slice(0, 4)}-12-31T00:00:00.000Z`),
      metric: "numeric",
      startValue: 0,
      targetValue: 12,
      currentValue: 9,
      unit: "books",
      logs: {
        create: [
          { type: "created" },
          { type: "progress", value: 8, createdAt: day(-40) },
          { type: "progress", value: 9, note: "Finished Atomic Habits", createdAt: day(-6) },
        ],
      },
    },
  });
  await prisma.goal.create({
    data: {
      userId,
      title: "Lose weight",
      category: "Health",
      color: "green",
      period: "half_year",
      startDate: day(-60),
      endDate: day(120),
      metric: "numeric",
      startValue: 78,
      targetValue: 70,
      currentValue: 75.5,
      unit: "kg",
      logs: { create: [{ type: "created" }, { type: "progress", value: 75.5, createdAt: day(-3) }] },
    },
  });

  // Tasks
  type T = Parameters<typeof prisma.task.create>[0]["data"];
  const t = (data: Omit<T, "user" | "userId">) => prisma.task.create({ data: { ...data, userId } as T });

  const deployTask = await t({
    title: "Deploy the API to Render",
    priority: "high",
    dueDate: day(0),
    dueTime: "11:00",
    listId: work.id,
    goalId: sub2.id,
    tags: tag("Work"),
    subtasks: {
      create: [
        { title: "Set env vars", completed: true },
        { title: "Run migrate deploy" },
        { title: "Check /health" },
      ],
    },
  });
  await t({
    title: "Fix calendar arrows in RTL",
    description: "Week arrows go the wrong way in Persian",
    priority: "high",
    dueDate: day(-1),
    listId: work.id,
    tags: tag("Work"),
  });
  await t({ title: "Write tests for capture", priority: "medium", dueDate: day(2), listId: work.id, tags: tag("Work") });
  await t({ title: "Code-split the bundle", priority: "low", dueDate: day(6), listId: work.id, goalId: sub2.id, tags: tag("Work") });
  await t({ title: "Set up Sentry", priority: "medium", dueDate: day(4), listId: work.id, goalId: sub2.id, tags: tag("Work") });
  await t({
    title: "Design the landing page",
    priority: "high",
    dueDate: day(-3),
    completed: true,
    completedAt: day(-2),
    listId: work.id,
    goalId: sub1.id,
    tags: tag("Work"),
  });
  await t({ title: "Pay the electricity bill", priority: "high", dueDate: day(1), listId: home.id, tags: tag("Bills") });
  await t({ title: "Pay the internet bill", priority: "medium", dueDate: day(-2), listId: home.id, tags: tag("Bills") });
  await t({ title: "Call Mom", priority: "medium", dueDate: day(0), dueTime: "20:00", tags: tag("Call", "Personal") });
  await t({ title: "Dinner: pasta", priority: "low", dueDate: day(0), dueTime: "19:00", listId: home.id, tags: tag("Meal") });
  await t({
    title: "Clean out the closet",
    priority: "low",
    dueDate: day(3),
    listId: home.id,
    tags: tag("Personal"),
    subtasks: { create: [{ title: "Winter clothes" }, { title: "Donate old clothes" }] },
  });
  await t({
    title: "Water the plants",
    priority: "low",
    dueDate: day(0),
    listId: home.id,
    repeat: "weekly",
    repeatWeekdays: [new Date(`${todayKey}T00:00:00Z`).getUTCDay()],
    repeatStart: day(0),
  });
  await t({
    title: "Daily inbox review",
    priority: "medium",
    dueDate: day(0),
    dueTime: "09:00",
    repeat: "daily",
    repeatStart: day(-10),
  });
  await t({ title: "Read the React Compiler article", priority: "low", listId: learning.id, tags: tag("Read later") });
  await t({ title: "Designing Data-Intensive Applications, chapter 5", priority: "medium", dueDate: day(5), listId: learning.id, goalId: reading.id });
  await t({ title: "Postgres indexing course", priority: "low", dueDate: day(10), listId: learning.id });
  await t({ title: "Book a dentist appointment", priority: "medium", tags: tag("Personal") });
  for (let i = 1; i <= 6; i++) {
    await t({
      title: `Finished task ${i}`,
      completed: true,
      completedAt: at(-i, "17:00"),
      dueDate: day(-i),
      listId: i % 2 ? work.id : home.id,
    });
  }

  // Habits (entries on most of the last 30 days)
  const habits = [
    { title: "Workout", color: "green", rate: 0.7 },
    { title: "Read 20 minutes", color: "purple", rate: 0.8 },
    { title: "8 glasses of water", color: "blue", rate: 0.6 },
    { title: "Meditate", color: "orange", rate: 0.4 },
  ];
  for (const [i, h] of habits.entries()) {
    const habit = await prisma.habit.create({
      data: { userId, title: h.title, color: h.color, startDate: day(-45), durationDays: i === 3 ? 66 : null },
    });
    const dates = [];
    for (let d = -30; d <= -1; d++) {
      // deterministic pseudo-random so re-runs look the same
      if (((d * 7919 + i * 104729) % 100 + 100) % 100 < h.rate * 100) dates.push(day(d));
    }
    if (i < 2) dates.push(day(0));
    await prisma.habitEntry.createMany({ data: dates.map((date) => ({ habitId: habit.id, date })) });
  }

  // Note folders + notes
  const ideasFolder = await prisma.noteFolder.create({ data: { userId, name: "Ideas", color: "yellow" } });
  const workFolder = await prisma.noteFolder.create({ data: { userId, name: "Neura", color: "blue", goalId: launch.id } });
  await prisma.note.createMany({
    data: [
      {
        userId,
        title: "Launch checklist",
        folderId: workFolder.id,
        goalId: launch.id,
        color: "blue",
        description:
          "<h2>Before launch</h2><ul><li><p>Domain and SSL</p></li><li><p>Database backup</p></li><li><p>Privacy page</p></li></ul><p>After launch: post on X and LinkedIn.</p>",
      },
      {
        userId,
        title: "Deploy notes",
        folderId: workFolder.id,
        taskId: deployTask.id,
        description:
          "<p>Render needs <code>BETTER_AUTH_SECRET</code> in production.</p><pre><code class=\"language-bash\">npx prisma migrate deploy</code></pre>",
      },
      {
        userId,
        title: "Recipe app idea",
        folderId: ideasFolder.id,
        color: "yellow",
        description: "<p>An app that suggests meals from what's in the fridge.</p>",
      },
      {
        userId,
        title: "Atomic Habits summary",
        listId: learning.id,
        color: "purple",
        description:
          "<p>Habits come from systems, not goals.</p><blockquote><p>You do not rise to the level of your goals. You fall to the level of your systems.</p></blockquote>",
      },
      { userId, title: "Guest Wi-Fi", description: "<p>Network: Home-Guest</p>" },
    ],
  });

  // Reminders
  const reminder = (title: string, start: Date, extra: Record<string, unknown> = {}) =>
    prisma.reminder.create({
      data: { userId, title, startAt: start, scheduledAt: start, nextAt: start, timeZone: TZ, weekdays: [], ...extra },
    });
  await reminder("Take vitamins", at(0, "10:00"), { repeat: "daily", startAt: at(-20, "10:00") });
  await reminder("Renew car insurance", at(5, "12:00"));
  await reminder("Back up the database", at(-1, "18:00"), { taskId: deployTask.id });
  await reminder("Weekly goal review", at(2, "20:00"), {
    repeat: "weekly",
    weekdays: [new Date(`${key(2)}T00:00:00Z`).getUTCDay()],
    goalId: launch.id,
    origin: "goal_auto",
    autoKind: "review",
  });

  // Events
  const event = (title: string, start: Date, durationMin: number, extra: Record<string, unknown> = {}) =>
    prisma.event.create({
      data: { userId, title, startAt: start, endAt: minutes(start, durationMin), timeZone: TZ, weekdays: [], ...extra },
    });
  await event("Dentist", at(0, "16:30"), 45, { location: "Downtown Dental Clinic", color: "red", remindMinutes: 30, notifyAt: at(0, "16:00") });
  await event("Team sync", at(1, "10:00"), 60, { color: "blue", repeat: "weekly", weekdays: [new Date(`${key(1)}T00:00:00Z`).getUTCDay()] });
  await event("Coffee with Sara", at(3, "17:00"), 90, { location: "Blue Bottle Cafe", color: "orange" });
  await event("Dad's birthday", at(8, "00:00"), 1440, { allDay: true, color: "pink", repeat: "yearly" });
  await event("Job interview", at(-2, "11:00"), 60, { color: "purple" });

  // Shopping
  const groceries = await prisma.shoppingList.create({ data: { userId, name: "Groceries", color: "green", position: 0 } });
  const shoes = await prisma.shoppingList.create({ data: { userId, name: "Shoes", color: "orange", position: 1 } });
  const items: [string, string, number | null, string | null, string | null, number | null, boolean][] = [
    [groceries.id, "Milk", 2, "pcs", "Dairy", 4, false],
    [groceries.id, "Yogurt", 1, "pcs", "Dairy", 3.5, false],
    [groceries.id, "Apples", 2, "kg", "Fruit", 6, false],
    [groceries.id, "Bread", 1, "pcs", "Bakery", 3, true],
    [groceries.id, "Rice", 5, "kg", null, 12, false],
    [groceries.id, "Spinach", 1, "pack", "Vegetables", 2.5, true],
    [shoes.id, "Nike Air Max 90", null, null, null, null, false],
  ];
  await prisma.shoppingItem.createMany({
    data: items.map(([listId, name, quantity, unit, category, price, checked], position) => ({
      userId,
      listId,
      name,
      quantity,
      unit,
      category,
      price,
      checked,
      checkedAt: checked ? at(-1, "18:00") : null,
      position,
    })),
  });

  // Brainstorms
  await prisma.brainstorm.createMany({
    data: [
      { userId, content: "Offline mode for Neura" },
      { userId, content: "Find a good productivity podcast", createdAt: at(-1, "22:00") },
      { userId, content: "Birthday gift for Dad\nmaybe a leather wallet", createdAt: at(-4, "09:00") },
      { userId, content: "Blog post idea: how I built Neura", status: "processed", processedAt: day(-2), convertedTo: null },
    ],
  });

  // Focus sessions (last 7 days)
  const focusTags = ["work", "study", "work", "personal", "work", "study", "work"] as const;
  for (let d = -6; d <= 0; d++) {
    const start = at(d, "09:30");
    const duration = (25 + ((d + 6) % 3) * 15) * 60;
    await prisma.focusSession.create({
      data: {
        userId,
        name: focusTags[d + 6] === "study" ? "Study" : "Work on Neura",
        tag: focusTags[d + 6],
        duration,
        startTime: start,
        endTime: new Date(start.getTime() + duration * 1000),
      },
    });
  }

  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
