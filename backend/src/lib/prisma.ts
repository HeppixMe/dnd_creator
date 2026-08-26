import { PrismaClient } from "@prisma/client";

// Single shared instance to avoid exhausting DB connections across
// hot-reloads in dev and across request handlers in prod.
export const prisma = new PrismaClient();
