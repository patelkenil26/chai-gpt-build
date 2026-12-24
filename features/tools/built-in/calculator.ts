import { tool } from "ai";
import { z } from "zod";

type Token =
  | { type: "number"; value: number }
  | { type: "op"; value: "+" | "-" | "*" | "/" | "%" | "^" }
  | { type: "paren"; value: "(" | ")" };

/** Tokenizes a math expression into numbers, operators, and parentheses. */
function tokenize(expression: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expression.length) {
    const ch = expression[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < expression.length && /[0-9.]/.test(expression[i])) {
        if (expression[i] === ".") dotCount += 1;
        if (dotCount > 1) throw new Error("Invalid number format");
        numStr += expression[i];
        i += 1;
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) throw new Error("Invalid numeric literal");
      tokens.push({ type: "number", value });
      continue;
    }

    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "%" || ch === "^") {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }

    if (ch === "(" || ch === ")") {
      tokens.push({ type: "paren", value: ch });
      i += 1;
      continue;
    }

    throw new Error(`Unsupported character '${ch}' in expression`);
  }

  return tokens;
}

/** Safe recursive-descent arithmetic evaluator (no `eval`). */
function evaluateExpression(expression: string): number {
  const tokens = tokenize(expression);
  if (tokens.length === 0) {
    throw new Error("Empty expression");
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAddSub(): number {
    let left = parseMulDiv();
    while (
      peek()?.type === "op" &&
      (peek()?.value === "+" || peek()?.value === "-")
    ) {
      const op = consume().value;
      const right = parseMulDiv();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseMulDiv(): number {
    let left = parsePower();
    while (
      peek()?.type === "op" &&
      (peek()?.value === "*" || peek()?.value === "/" || peek()?.value === "%")
    ) {
      const op = consume().value;
      const right = parsePower();
      if (op === "*") left *= right;
      else if (op === "/") {
        if (right === 0) throw new Error("Division by zero");
        left /= right;
      } else {
        if (right === 0) throw new Error("Modulo by zero");
        left %= right;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === "op" && peek()?.value === "^") {
      consume();
      const exponent = parsePower();
      return Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === "op" && peek()?.value === "-") {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === "op" && peek()?.value === "+") {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const token = peek();
    if (!token) throw new Error("Unexpected end of expression");

    if (token.type === "number") {
      consume();
      return token.value;
    }

    if (token.type === "paren" && token.value === "(") {
      consume();
      const value = parseAddSub();
      const closing = consume();
      if (!closing || closing.type !== "paren" || closing.value !== ")") {
        throw new Error("Missing closing parenthesis");
      }
      return value;
    }

    throw new Error("Unexpected token in expression");
  }

  const result = parseAddSub();
  if (pos !== tokens.length) {
    throw new Error("Unexpected trailing tokens in expression");
  }
  if (!Number.isFinite(result)) {
    throw new Error("Result is not finite");
  }

  return result;
}

/**
 * Tool: evaluates arithmetic expressions safely without `eval`.
 */
export const calculateTool = tool({
  description:
    "Evaluate a mathematical arithmetic expression accurately (supports +, -, *, /, %, ^, and parentheses). Use this whenever exact math calculations are needed.",
  inputSchema: z.object({
    expression: z
      .string()
      .min(1)
      .max(200)
      .describe("Arithmetic expression, e.g. '(1250 * 0.18) + 499'."),
  }),
  execute: async ({ expression }) => {
    try {
      const result = evaluateExpression(expression);
      return {
        expression,
        result,
      };
    } catch (error) {
      return {
        expression,
        error:
          error instanceof Error
            ? error.message
            : "Could not evaluate expression",
      };
    }
  },
});
