"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { z } from "zod";
import { Loader2, UserPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { toast } from "sonner";
import { Eye, EyeOff, LogIn } from "lucide-react";
import Image from "next/image";

type Errors = {
  nome?: string;
  email?: string;
  senha?: string;
};

// function formatPhone(value: string) {
//   const digits = value.replace(/\D/g, "").slice(0, 11);

//   if (digits.length === 0) return "";
//   if (digits.length <= 2) return `(${digits}`;
//   if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;

//   return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
// }

const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Digite seu e-mail.")
    .email("Digite um e-mail válido."),
  senha: z
    .string()
    .min(1, "Preencha sua senha.")
    .min(6, "A senha deve ter pelo menos 6 caracteres."),
});

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  async function handleContinue(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      setLoading(true);
      setErrors({});

      const loginResult = loginSchema.safeParse({ email, senha });

      if (!loginResult.success) {
        const fieldErrors = loginResult.error.flatten().fieldErrors;

        setErrors({
          email: fieldErrors.email?.[0],
          senha: fieldErrors.senha?.[0],
        });

        toast.error("Verifique os campos obrigatórios.");
        return;
      }

      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password: senha,
        redirect: false,
      });

      if (result?.error) {
        if (result.code === "EMAIL_NOT_VERIFIED") {
          toast.error("Confirme seu e-mail antes de entrar.");
        } else {
          setErrors((prev) => ({
            ...prev,
            senha: "E-mail ou senha inválidos",
          }));
          toast.error("E-mail ou senha inválidos.");
        }
        return;
      }

      toast.success("Login realizado!");
      router.push("/agendar");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen">
      <div className="hidden lg:flex lg:w-1/2 bg-primary text-white">
        <div className="flex flex-col justify-center items-center px-16">
          <h2 className="text-5xl text-center font-bold mb-6">
            Agende seus serviços com facilidade
          </h2>

          <p className="text-lg opacity-90">
            Encontre horários disponíveis, acompanhe seus agendamentos e
            gerencie seus atendimentos em poucos cliques.
          </p>

          <Image
            width={500}
            height={500}
            src="/login-destaque.svg"
            alt="Agenda"
            className="mt-10 max-w-md"
          />
        </div>
      </div>
      <div className="flex w-full items-center justify-center px-6 lg:w-1/2">
        <div className="">
          <div className="space-y-2 ">
            <h1 className="text-2xl sm:text-3xl font-semibold">
              Acesse sua conta
            </h1>
            <p className="text-muted-foreground">
              Entre para visualizar seus agendamentos e marcar novos horários.
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleContinue}>
            {/* TELEFONE */}
            <p className="text-sm text-muted-foreground">E-Mail</p>
            <div className="space-y-1.5">
              <FormField>
                <Input
                  id="email"
                  type="email"
                  placeholder="exemplo@gmail.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  className={
                    errors.email
                      ? "border-red-500 focus-visible:ring-red-500"
                      : ""
                  }
                />
              </FormField>

              {errors.email && (
                <p className="text-sm text-red-500">{errors.email}</p>
              )}
            </div>
            {/* SENHA */}

            <div className="space-y-1.5">
              <p className="text-sm text-muted-foreground">Digite sua senha</p>
              <FormField>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Digite sua senha"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </FormField>
              {errors.senha && (
                <p className="text-sm text-red-500">{errors.senha}</p>
              )}
              <button
                type="button"
                onClick={() => router.push("/forgot-password")}
                className="text-sm text-primary cursor-pointer text-end hover:underline"
              >
                Esqueci minha senha
              </button>
            </div>
            <Button className="w-full h-11" type="submit">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Entrar
                </>
              )}
            </Button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 shrink-0 text-xs uppercase text-muted-foreground">
                ou
              </span>
              <div className="flex-grow border-t border-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full h-11 bg-white text-gray-900 border-gray-300 hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
              disabled={loading || googleLoading}
              onClick={async () => {
                setGoogleLoading(true);
                await signIn("google", { callbackUrl: "/estabelecimentos" });
              }}
            >
              {googleLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Conectando com Google...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  Entrar com Google
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full h-11"
              onClick={() => router.push("/cadastro")}
            >
              <UserPlus className="h-4 w-4" />
              Criar minha conta
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
