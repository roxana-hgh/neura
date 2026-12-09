// Demo data for one user, so the dashboard has something to show.
// Run from neura-api:  node --env-file=.env prisma/seed-dashboard.mjs
// Only adds rows for the user below; refuses to run twice (pass --force to add again anyway).
import { PrismaClient } from "@prisma/client";
import { TZDate } from "@date-fns/tz";

const USER_ID = "6yHmVNsJ7FhaS6Gwo5LfrcExQXEQkKQk";
const USER_EMAIL = "ryanjames@test.com";
const MARKER_LIST = "Website launch";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findUnique({ where: { id: USER_ID }, include: { notificationSettings: true } });
  if (!user || user.email !== USER_EMAIL) throw new Error(`No user with id ${USER_ID} and email ${USER_EMAIL}`);

  if (!process.argv.includes("--force")) {
    const seeded = await prisma.taskList.findFirst({ where: { userId: USER_ID, name: MARKER_LIST } });
    if (seeded) throw new Error("Already seeded (a 'Website launch' list exists). Pass --force to add again.");
  }

  const tz = user.notificationSettings?.timeZone ?? "Asia/Tehran";
  const now = TZDate.tz(tz);
  const [Y, M, D] = [now.getFullYear(), now.getMonth(), now.getDate()];

  /** Local wall-clock time in the user's zone, `days` from today. */
  const at = (days, h, m = 0) => new TZDate(Y, M, D + days, h, m, tz);
  /** "yyyy-MM-dd" key `days` from today (local). */
  const key = (days) => {
    const d = new TZDate(Y, M, D + days, 12, 0, tz);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  /** Calendar days are stored as 00:00 UTC of the key. */
  const day = (days) => new Date(`${key(days)}T00:00:00.000Z`);
  const userId = USER_ID;

  // ── Tags and lists ────────────────────────────────────────────────────────
  const tag = async (name, color) =>
    prisma.taskTag.upsert({ where: { userId_name: { userId, name } }, update: {}, create: { userId, name, color } });
  const [bills, home, call, meal] = [
    await tag("Bills", "green"), await tag("Home", "orange"), await tag("Call", "blue"), await tag("Meal", "yellow"),
  ];

  const website = await prisma.taskList.create({ data: { userId, name: MARKER_LIST, color: "blue", description: "New marketing site, live by the end of the month" } });
  const personal = await prisma.taskList.create({ data: { userId, name: "Personal", color: "green" } });
  const study = await prisma.taskList.create({ data: { userId, name: "Spanish course", color: "purple" } });

  // ── Goals ─────────────────────────────────────────────────────────────────
  const launchGoal = await prisma.goal.create({
    data: {
      userId, title: "Launch the new website", color: "blue", period: "monthly", metric: "task",
      startDate: day(-12), endDate: day(18), successCriteria: "Site live with pricing and blog",
    },
  });
  await prisma.goal.create({
    data: {
      userId, title: "Read 12 books this year", color: "purple", period: "yearly", metric: "numeric",
      startDate: day(-340), endDate: day(24), startValue: 0, targetValue: 12, currentValue: 9, unit: "books",
    },
  });
  await prisma.goal.create({
    data: {
      userId, title: "Run 50 km this month", color: "orange", period: "monthly", metric: "numeric",
      startDate: day(-8), endDate: day(21), startValue: 0, targetValue: 50, currentValue: 14, unit: "km",
    },
  });
  await prisma.goal.create({
    data: {
      userId, title: "Finish Spanish A2", color: "green", period: "quarterly", metric: "manual",
      startDate: day(-60), endDate: day(-2), currentValue: 70,
    },
  });

  // ── Tasks ─────────────────────────────────────────────────────────────────
  const task = (data) =>
    prisma.task.create({
      data: {
        userId,
        priority: "medium",
        ...data,
        completedAt: data.completed ? at(0, 9, 40) : null,
        tags: data.tags ? { connect: data.tags.map((t) => ({ id: t.id })) } : undefined,
      },
    });

  // today
  await task({ title: "Review the launch checklist", priority: "high", dueDate: day(0), listId: website.id, goalId: launchGoal.id,
    subtasks: { create: [{ title: "Forms", completed: true }, { title: "SEO tags" }, { title: "404 page" }] } });
  await task({ title: "Send invoice to Northwind", dueDate: day(0), dueTime: "11:00", listId: website.id });
  await task({ title: "Fix the pricing page layout on mobile", priority: "high", dueDate: day(0), dueTime: "16:30", listId: website.id, goalId: launchGoal.id });
  await task({ title: "Spanish lesson 14", priority: "low", dueDate: day(0), listId: study.id });
  await task({ title: "Write release notes", priority: "low", dueDate: day(0), completed: true, listId: website.id, goalId: launchGoal.id });
  await task({ title: "Reply to Sara about the logo", dueDate: day(0), completed: true });
  await task({ title: "Call mom", dueDate: day(0), dueTime: "20:00", tags: [call], listId: personal.id });

  // overdue
  await task({ title: "Update the portfolio page", dueDate: day(-1), listId: website.id });
  await task({ title: "Book a dentist check-up", priority: "low", dueDate: day(-3), listId: personal.id });
  await task({ title: "Pay the internet bill", priority: "high", dueDate: day(-1), tags: [bills] });

  // the coming days
  await task({ title: "Prepare the investor deck", priority: "high", dueDate: day(2) });
  await task({ title: "Retro notes for the team", dueDate: day(1), dueTime: "10:00", listId: website.id });
  await task({ title: "Renew the domain", dueDate: day(3), listId: website.id, goalId: launchGoal.id });
  await task({ title: "Spanish quiz", priority: "high", dueDate: day(4), dueTime: "18:00", listId: study.id });
  await task({ title: "Write the first blog post", dueDate: day(5), listId: website.id, goalId: launchGoal.id });

  // life admin
  await task({ title: "Pay the electricity bill", dueDate: day(1), tags: [bills] });
  await task({ title: "Clean the kitchen", priority: "low", tags: [home] });
  await task({ title: "Plan meals for the week", dueDate: day(2), tags: [meal] });

  // done earlier this week (for the weekly numbers)
  for (const [i, title] of ["Set up analytics", "Draft the homepage copy", "Choose the font pair", "Order the new chair"].entries()) {
    await task({ title, dueDate: day(-1 - i), completed: true, listId: i < 3 ? website.id : personal.id });
  }

  // ── Events ────────────────────────────────────────────────────────────────
  const event = (data) => prisma.event.create({ data: { userId, timeZone: tz, color: "blue", ...data } });
  await event({ title: "Team stand-up", startAt: at(0, 9, 30), endAt: at(0, 9, 45), repeat: "weekly", weekdays: [0, 1, 2, 3, 6] });
  await event({ title: "Lunch with Alex", startAt: at(0, 13), endAt: at(0, 14), location: "Café Lamiz", color: "green", remindMinutes: 30 });
  await event({ title: "Design review", startAt: at(0, 15), endAt: at(0, 16), location: "Meeting room 2", color: "purple" });
  await event({ title: "Gym", startAt: at(0, 18, 30), endAt: at(0, 19, 30), color: "orange" });
  await event({ title: "Dentist", startAt: at(1, 10), endAt: at(1, 10, 45), location: "Dr. Karimi's clinic", color: "red", remindMinutes: 60 });
  await event({ title: "Ali's birthday", allDay: true, startAt: at(2, 0), endAt: at(3, 0), color: "pink" });
  await event({ title: "Interview: frontend developer", startAt: at(4, 14), endAt: at(4, 15), color: "purple" });
  await event({ title: "Movie night", startAt: at(5, 20), endAt: at(5, 22, 30), location: "Home", color: "yellow" });

  // ── Reminders ─────────────────────────────────────────────────────────────
  const reminder = (title, when, extra = {}) =>
    prisma.reminder.create({ data: { userId, title, startAt: when, scheduledAt: when, nextAt: when, timeZone: tz, weekdays: [], ...extra } });
  await reminder("Water the plants", at(0, 8));
  await reminder("Take vitamins", at(0, 21), { repeat: "daily", startAt: at(-10, 21) });
  await reminder("Pay rent", at(3, 10), { repeat: "monthly", startAt: at(-27, 10) });
  await reminder("Pick up the dry cleaning", at(1, 17, 30));

  // ── Habits ────────────────────────────────────────────────────────────────
  const habits = [
    { title: "Read 20 minutes", color: "#3b82f6", every: [0, 1, 2, 4, 5, 7, 8, 9, 11, 12, 14, 15, 16, 18, 19, 21, 22, 23, 25, 26] },
    { title: "Work out", color: "#f97316", every: [1, 3, 5, 8, 10, 12, 15, 17, 19, 22, 24, 26] },
    { title: "Drink 8 glasses of water", color: "#0ea5e9", every: [0, 1, 2, 3, 4, 6, 7, 9, 10, 11, 13, 14, 16, 17, 18, 20, 21, 23, 24, 25] },
    { title: "Meditate", color: "#14b8a6", every: [2, 3, 6, 7, 10, 13, 14, 20, 27] },
  ];
  for (const h of habits) {
    await prisma.habit.create({
      data: {
        userId, title: h.title, color: h.color, startDate: day(-28),
        entries: { create: h.every.map((d) => ({ date: day(-d) })) },
      },
    });
  }

  // ── Focus sessions (the past 7 days) ──────────────────────────────────────
  const focus = [
    [0, 9, 50, "Landing page copy", "work"], [0, 7, 25, "Spanish vocab", "study"],
    [-1, 10, 90, "Pricing page", "work"], [-1, 15, 45, "Code review", "work"],
    [-2, 9, 60, "Blog outline", "work"], [-3, 11, 30, "Spanish grammar", "study"],
    [-3, 16, 75, "Analytics setup", "work"], [-4, 10, 50, "Investor deck", "work"], [-5, 20, 40, "Reading", "personal"],
  ];
  for (const [d, h, min, name, tag] of focus) {
    await prisma.focusSession.create({
      data: { userId, name, tag, duration: min * 60, startTime: at(d, h), endTime: at(d, h, min) },
    });
  }

  // ── Shopping ──────────────────────────────────────────────────────────────
  const groceries = await prisma.shoppingList.create({ data: { userId, name: "Groceries", color: "green", position: 0 } });
  const homeList = await prisma.shoppingList.create({ data: { userId, name: "Home", color: "orange", position: 1 } });
  const items = [
    [groceries, "Milk", 2, "l", "Dairy", false], [groceries, "Eggs", 12, "pcs", "Dairy", true],
    [groceries, "Apples", 1, "kg", "Fruit", false], [groceries, "Bread", 1, null, "Bakery", false],
    [groceries, "Coffee beans", 1, "pack", null, true], [groceries, "Spinach", null, null, "Vegetables", false],
    [homeList, "Light bulbs", 4, "pcs", null, false], [homeList, "Dish soap", 1, null, null, false],
  ];
  for (const [i, [list, name, quantity, unit, category, checked]] of items.entries()) {
    await prisma.shoppingItem.create({
      data: { userId, listId: list.id, name, quantity, unit, category, checked, checkedAt: checked ? at(0, 9) : null, position: i },
    });
  }

  // ── Intentions ("These days") ─────────────────────────────────────────────
  for (const title of ["Ship the new website", "Sleep before midnight", "Run three times a week"]) {
    await prisma.intention.create({ data: { userId, title } });
  }

  console.log(`Seeded the dashboard for ${USER_EMAIL} (time zone ${tz}, today ${key(0)}).`);
}

main()
  .catch((e) => {
    console.error(e.message ?? e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
