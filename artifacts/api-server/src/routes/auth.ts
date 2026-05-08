import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, updateProfileSchema } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { signToken } from "../lib/jwt";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_RE = /^[\p{L}\s'\-]+$/u;

function safeUserResponse(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    elevenLabsVoiceId: user.elevenLabsVoiceId,
    nativeAccent: user.nativeAccent,
  };
}

router.post("/register", async (req, res) => {
  try {
    const { email, password, displayName } = req.body as {
      email?: unknown;
      password?: unknown;
      displayName?: unknown;
    };

    // Type guards
    if (typeof email !== "string" || typeof password !== "string" || typeof displayName !== "string") {
      res.status(400).json({ error: "Invalid request body." });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = displayName.trim();

    // Email
    if (!trimmedEmail) {
      res.status(400).json({ error: "Email is required." });
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }
    if (trimmedEmail.length > 254) {
      res.status(400).json({ error: "Email address is too long." });
      return;
    }

    // Display name
    if (!trimmedName) {
      res.status(400).json({ error: "Name is required." });
      return;
    }
    if (trimmedName.length < 2) {
      res.status(400).json({ error: "Name must be at least 2 characters." });
      return;
    }
    if (trimmedName.length > 50) {
      res.status(400).json({ error: "Name must be 50 characters or fewer." });
      return;
    }
    if (!NAME_RE.test(trimmedName)) {
      res.status(400).json({ error: "Name can only contain letters, spaces, hyphens, and apostrophes." });
      return;
    }

    // Password
    if (!password) {
      res.status(400).json({ error: "Password is required." });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "Password must be at least 8 characters." });
      return;
    }
    if (password.length > 128) {
      res.status(400).json({ error: "Password must be 128 characters or fewer." });
      return;
    }
    if (!/[0-9!@#$%^&*()\-_=+\[\]{};':"\\|,.<>/?]/.test(password)) {
      res.status(400).json({ error: "Password must include at least one number or special character." });
      return;
    }

    // Duplicate check
    const existing = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, trimmedEmail))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: "Email already registered. Please sign in instead." });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [user] = await db
      .insert(usersTable)
      .values({ email: trimmedEmail, passwordHash, displayName: trimmedName })
      .returning();

    const token = signToken({ userId: user.id, email: user.email });
    res.status(201).json({ token, user: safeUserResponse(user) });
  } catch (err) {
    req.log.error({ err }, "Register error");
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as { email?: unknown; password?: unknown };

    if (typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ error: "Invalid request body." });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail || !EMAIL_RE.test(trimmedEmail)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }
    if (!password) {
      res.status(400).json({ error: "Password is required." });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, trimmedEmail))
      .limit(1);

    // Use constant-time compare even when user not found (prevents timing attacks)
    const dummyHash = "$2a$12$invalidhashfortimingprotectiononly00000000000000000000";
    const valid = user
      ? await bcrypt.compare(password, user.passwordHash)
      : await bcrypt.compare(password, dummyHash).then(() => false);

    if (!user || !valid) {
      res.status(401).json({ error: "Incorrect email or password." });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email });
    res.json({ token, user: safeUserResponse(user) });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    res.json(safeUserResponse(user));
  } catch (err) {
    req.log.error({ err }, "Get me error");
    res.status(500).json({ error: "Failed to fetch user." });
  }
});

router.put("/profile", requireAuth, async (req, res) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid profile data." });
      return;
    }

    const updates: Partial<typeof usersTable.$inferInsert> = { updatedAt: new Date() };
    if (parsed.data.displayName !== undefined) {
      const name = parsed.data.displayName.trim();
      if (name.length < 2 || name.length > 50) {
        res.status(400).json({ error: "Name must be between 2 and 50 characters." });
        return;
      }
      updates.displayName = name;
    }
    if (parsed.data.elevenLabsVoiceId !== undefined) updates.elevenLabsVoiceId = parsed.data.elevenLabsVoiceId;
    if (parsed.data.nativeAccent !== undefined) updates.nativeAccent = parsed.data.nativeAccent;

    const [user] = await db
      .update(usersTable)
      .set(updates)
      .where(eq(usersTable.id, req.user!.userId))
      .returning();

    res.json(safeUserResponse(user));
  } catch (err) {
    req.log.error({ err }, "Profile update error");
    res.status(500).json({ error: "Failed to update profile." });
  }
});

export default router;
