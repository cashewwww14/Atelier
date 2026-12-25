import { profile } from "./profile";

export interface Stop {
  org: string;
  role: string;
  period: string;
  place?: string;
  points: readonly string[];
  /** Printed instead of the name. `d` is the height it is drawn at. */
  logo?: { src: string; w: number; h: number; d: number };
  certificate?: { label: string; url: string };
  project?: { label: string; href: string };
}

const { school, degree, gpa, period } = profile.education;

/**
 * The path so far, newest first, ending where it set out.
 *
 * The scene plants one flag along its trail for each of these, so the page and
 * the walk beside it can never disagree about how many there are.
 */
export const JOURNEY: readonly Stop[] = [...profile.experience, { org: school, role: degree, period, points: [`GPA ${gpa}.`] }];
