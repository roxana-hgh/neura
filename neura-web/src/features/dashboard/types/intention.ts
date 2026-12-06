/** Something the user is focusing on these days ("sleep earlier", "learn chess"); not a task */
export interface Intention {
  id: string;
  title: string;
  createdAt: string;
}

/** Same limits as the API */
export const MAX_INTENTION_TITLE = 80;
export const MAX_INTENTIONS = 8;
