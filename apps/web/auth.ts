import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { rawDb } from "@/lib/db";
import { resolveGoogleClientUser, resolveGoogleTeamUser } from "@/lib/google-auth";
import { loginSchema } from "@/lib/validations/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export type SessionRole = "ADMIN" | "STAFF" | "CLIENT";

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

class EmailNotVerifiedError extends CredentialsSignin {
  code = "EMAIL_NOT_VERIFIED";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/adminLogin",
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials, req) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const ip = req ? getClientIp(req) : "unknown";
        const [emailRate, ipRate] = await Promise.all([
          checkRateLimit(`login:email:${email}`, 15, 60_000),
          checkRateLimit(`login:ip:${ip}`, 30, 60_000),
        ]);
        if (!emailRate.allowed || !ipRate.allowed) {
          return null;
        }

        const user = await rawDb.user.findUnique({
          where: { email },
          include: {
            memberships: {
              where: {
                isActive: true,
                business: { isActive: true },
              },
              include: {
                business: {
                  select: {
                    id: true,
                    slug: true,
                    name: true,
                    isActive: true,
                  },
                },
              },
              orderBy: { createdAt: "asc" },
              take: 1,
            },
          },
        });

        if (!user || !user.passwordHash) {
          return null;
        }

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) {
          return null;
        }

        if (!user.emailVerifiedAt && !user.isSuperAdmin) {
          throw new EmailNotVerifiedError();
        }

        const membership = user.memberships[0];

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          memberId: membership?.id ?? "",
          businessId: membership?.business.id ?? "",
          businessSlug: membership?.business.slug ?? "",
          businessName: membership?.business.name ?? "Servix",
          role: membership?.role ?? (user.isSuperAdmin ? "ADMIN" : "CLIENT"),
          isSuperAdmin: user.isSuperAdmin,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        const googleInput = {
          email: profile?.email ?? user?.email,
          emailVerified: Boolean(
            (profile as { email_verified?: boolean } | undefined)?.email_verified,
          ),
          name: profile?.name ?? user?.name,
          image:
            (profile as { picture?: string } | undefined)?.picture ??
            user?.image ??
            null,
          providerAccountId: account.providerAccountId,
        };
        const teamResult = await resolveGoogleTeamUser(googleInput);
        if (teamResult.ok) {
          Object.assign(user, teamResult.user);
          return true;
        }
        if (teamResult.reason === "EMAIL_NOT_VERIFIED") {
          return false;
        }
        const clientResult = await resolveGoogleClientUser(googleInput);
        if (!clientResult.ok) {
          return false;
        }
        Object.assign(user, clientResult.user);
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.userId = user.id;
        token.image = user.image ?? null;
        token.memberId = user.memberId;
        token.businessId = user.businessId;
        token.businessSlug = user.businessSlug;
        token.businessName = user.businessName;
        token.role = user.role;
        token.isSuperAdmin = user.isSuperAdmin;
      }
      if (trigger === "update" && session?.businessId && token.userId) {
        const membership = await rawDb.businessMember.findFirst({
          where: {
            userId: String(token.userId),
            businessId: String(session.businessId),
            isActive: true,
            business: { isActive: true },
          },
          select: {
            id: true,
            role: true,
            business: { select: { id: true, slug: true, name: true } },
          },
        });
        if (membership) {
          token.memberId = membership.id;
          token.businessId = membership.business.id;
          token.businessSlug = membership.business.slug;
          token.businessName = membership.business.name;
          token.role = membership.role;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) {
        session.user.id = String(token.userId);
        session.user.image = token.image ? String(token.image) : null;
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
