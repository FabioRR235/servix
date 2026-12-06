import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { rawDb } from "@/lib/db";
import { loginSchema } from "@/lib/validations/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export type SessionRole = "ADMIN" | "STAFF";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      memberId: string;
      businessId: string;
      businessSlug: string;
      businessName: string;
      role: SessionRole;
      isSuperAdmin: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    memberId: string;
    businessId: string;
    businessSlug: string;
    businessName: string;
    role: SessionRole;
    isSuperAdmin: boolean;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/adminLogin",
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const rate = checkRateLimit(`login:${email}`, 15, 60_000);
        if (!rate.allowed) {
          return null;
        }

        const user = await rawDb.user.findUnique({
          where: { email },
          include: {
            memberships: {
              where: { isActive: true },
              include: {
                business: {
                  select: {
                    id: true,
                    slug: true,
                    name: true,
                  },
                },
              },
              orderBy: { createdAt: "asc" },
              take: 1,
            },
          },
        });

        if (!user) {
          return null;
        }

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) {
          return null;
        }

        const membership = user.memberships[0];
        if (!membership && !user.isSuperAdmin) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          memberId: membership?.id ?? "",
          businessId: membership?.business.id ?? "",
          businessSlug: membership?.business.slug ?? "",
          businessName: membership?.business.name ?? "Servix",
          role: membership?.role ?? "ADMIN",
          isSuperAdmin: user.isSuperAdmin,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
        token.memberId = user.memberId;
        token.businessId = user.businessId;
        token.businessSlug = user.businessSlug;
        token.businessName = user.businessName;
        token.role = user.role;
        token.isSuperAdmin = user.isSuperAdmin;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) {
        session.user.id = String(token.userId);
        session.user.memberId = String(token.memberId);
        session.user.businessId = String(token.businessId);
        session.user.businessSlug = String(token.businessSlug);
        session.user.businessName = String(token.businessName);
        session.user.role = token.role as SessionRole;
        session.user.isSuperAdmin = Boolean(token.isSuperAdmin);
      }
      return session;
    },
  },
});
