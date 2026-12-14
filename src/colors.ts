const RESET = "\u001b[0m";

const CODES = {
  cyan: "36",
  yellow: "33",
  green: "32",
  red: "31",
} as const;

type Color = keyof typeof CODES;

export function shouldUseColor(): boolean {
  if (process.env.NO_COLOR) return false;

  const forced = process.env.FORCE_COLOR;
  if (forced && forced !== "0" && forced !== "false") return true;

  if (process.env.TERM === "dumb") return false;

  return Boolean(process.stdout.isTTY);
}

function paint(text: string, color: Color): string {
  if (!shouldUseColor() || text.length === 0) return text;
  return `\u001b[${CODES[color]}m${text}${RESET}`;
}

export function paintMenu(text: string): string {
  return paint(text, "cyan");
}

export function paintTemperature(text: string): string {
  return paint(text, "yellow");
}

export function paintSuccess(text: string): string {
  return paint(text, "green");
}

export function paintError(text: string): string {
  return paint(text, "red");
}

export function stripAnsi(text: string): string {
  return text.replace(/\u001b\[[0-9;]*m/g, "");
}
