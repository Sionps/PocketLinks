import { prisma } from "../db/prisma";
import { AppError } from "../../lib/errors";

export async function register(email: string, password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError("EMAIL_ALREADY_EXISTS", `Email "${email}" is already registered`);

  const passwordHash = await Bun.password.hash(password);
  return prisma.user.create({
    data: { email, passwordHash },
    select: { id: true, email: true, createdAt: true },
  });
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, passwordHash: true },
  });
  if (!user) throw new AppError("INVALID_CREDENTIALS");

  const valid = await Bun.password.verify(password, user.passwordHash);
  if (!valid) throw new AppError("INVALID_CREDENTIALS");

  return { id: user.id, email: user.email };
}
