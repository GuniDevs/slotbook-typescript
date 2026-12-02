export interface Config {
  port: number;
  tokenSecret: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const tokenSecret = env.TOKEN_SECRET ?? "";
  if (tokenSecret.length < 32) throw new Error("TOKEN_SECRET must be at least 32 characters.");
  const port = Number(env.PORT ?? 3100);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT is not valid.");
  return { port, tokenSecret };
}
