/** Live Round 1 mentor availability. Filled from the server config at page load and refreshed when a team opens the mentor step. */
export type MentorInfo = { enabled: boolean; cap: number; caps: Record<string, number | string>; load: Record<string, number> };
export const MENTOR_STATE: MentorInfo = { enabled: true, cap: 2, caps: {}, load: {} };

export const capOf = (info: MentorInfo, name: string) => {
  const c = info.caps[name];
  return c !== undefined && c !== '' ? Number(c) : info.cap;
};
