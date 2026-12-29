export interface PgnIdea {
  /** SAN from the start position up to and including the commented move. */
  path: string[];
  text: string;
}

export interface PgnChapter {
  name: string;
  /** The main line, without its side lines. */
  main: string[];
  ideas: PgnIdea[];
}

/** Reads a generated course PGN: per game its main line, and every comment with the moves that lead to it. */
export function readCoursePgn(pgn: string): PgnChapter[] {
  return pgn
    .split(/(?=\[Event ")/)
    .filter((g) => g.startsWith('[Event'))
    .map((game) => {
      const name = /\[Event "([^"]*)"\]/.exec(game)?.[1] ?? '';
      const body = game.replace(/^\[[^\n]*\]\s*$/gm, '');
      const ideas: PgnIdea[] = [];
      const stack: string[][] = [];
      let path: string[] = [];
      for (const m of body.matchAll(/\{([^}]*)\}|([()])|(\d+)(\.+)|([^\s(){}]+)/g)) {
        const [, comment, paren, number, dots, word] = m;
        if (comment !== undefined) ideas.push({ path: [...path], text: comment.replace(/\s+/g, ' ').trim() });
        else if (paren === '(') {
          stack.push(path);
          path = path.slice(0, -1);
        } else if (paren === ')') path = stack.pop() ?? [];
        else if (number) path = path.slice(0, (Number(number) - 1) * 2 + (dots.length > 1 ? 1 : 0));
        else if (word && !/^(\*|1-0|0-1|1\/2-1\/2|\$\d+)$/.test(word)) path = [...path, word];
      }
      return { name, main: path, ideas };
    });
}

/** ["d4","Nf6","Bf4"] → "1.d4 Nf6 2.Bf4" */
export function numbered(moves: string[]): string {
  return moves.map((m, i) => (i % 2 === 0 ? `${i / 2 + 1}.${m}` : m)).join(' ');
}
