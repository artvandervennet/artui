/** Hiding content from sight while screen readers still read it. */

/** CSS declarations that take an element out of sight but not out of the accessibility tree. */
export const VISUALLY_HIDDEN =
  'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0';
