export interface CourseSpec {
  /** Stable id; existing ids are kept so copies already made stay linked by name. */
  id: string;
  title: string;
  color: 'white' | 'black';
  /** SAN moves from the start position that define the course (both sides). */
  root: string[];
  /** Shown instead of the numbered root moves when the course has several first moves. */
  movesLabel?: string;
  /**
   * Gambit courses that teach a move the engine dislikes on purpose: a spec choice far below the
   * engine's best becomes a report warning instead of stopping the build.
   */
  allowDubious?: boolean;
  /** One or two sentences for the Library card. */
  description: string;
  /** Short paragraph shown on the card's detail: what the repertoire aims for. */
  summary: string;
  params: {
    /** Keep an opponent reply when (chance of reaching its position) ≥ minReach. */
    minReach: number;
    /** …and it has at least this many master games. */
    minMoveGames: number;
    /** Stop expanding an opponent position with fewer master games than this. */
    minGames: number;
    /** Stop at this ply (half-moves from the start), always after our move. */
    maxPly: number;
    /**
     * Chapter names come from the deepest opening name at or before this ply, cut to the
     * variation level ("Sicilian Defense: Najdorf Variation"); deeper names are sub-variations.
     */
    chapterPly: number;
    /** Chapters with fewer lines merge into their parent opening name. */
    minChapterLines: number;
    /**
     * For gambits masters rarely play: where the Masters database has fewer than minGames games,
     * the opponent's replies come from the engine instead (its best `count` moves within
     * `withinCp` of the best), so the course still shows the critical defences.
     */
    engineReplies?: { count: number; withinCp: number };
  };
  /** Our move by position: key = SAN path from the start (space-separated), value = SAN. */
  choices?: Record<string, string>;
  /**
   * Positions where the course teaches several systems of one opening (Najdorf and Dragon
   * inside the Sicilian): every listed move of ours is expanded, each becoming its own chapter.
   * Same path keys as `choices`.
   */
  systems?: Record<string, string[]>;
  /** Opponent replies never to include, by the same path key. */
  exclude?: Record<string, string[]>;
  /** Opponent replies to include even below the threshold. */
  include?: Record<string, string[]>;
  /** Comment shown after the last move of the path. Plans, structures, traps. */
  ideas: Record<string, string>;
}
