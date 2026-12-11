/* Claude FM: a live stream of music on YouTube, hosted by Anthropic's
   official Claude account, which a site with `claudeFm` plays in YouTube's
   own player. What the page, the script, the policy and the checks agree
   on about it. */

export const CLAUDE_FM = {
  /** What the account menu's row, the panel's block and the frame are
      called, in every language: it's the stream's name. */
  name: "Claude FM",
  /** Whose player it is, beside the name in the account menu's row. */
  host: "YouTube",
  /** Where the player comes from: YouTube's domain that sets no cookie
      until a video plays. The policy lets a frame come from here, on a
      site with `claudeFm` alone. */
  origin: "https://www.youtube-nocookie.com",
  /** The stream's id on YouTube. A stream that's started again gets a new
      one: then this changes. */
  video: "tRsQsTMvPNg",
  /** Its block in the details panel, as a section's name: its heading is
      #panel-claude-fm. */
  section: "claude-fm",
} as const;

/** The address the frame shows: YouTube's player for the stream, which
    starts as it loads, in the page and not full screen on a phone, and
    offers no other channel's videos. */
export const CLAUDE_FM_ADDRESS = `${CLAUDE_FM.origin}/embed/${CLAUDE_FM.video}?autoplay=1&playsinline=1&rel=0`;
