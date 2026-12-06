"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { z } from "zod";
import { Eye, EyeOff, Loader2, LogIn, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { useAuthStore } from "@/store/auth.store";

type Errors = {
  email?: string;
  senha?: string;
};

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

export default function BusinessClientLoginPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;
  const setCliente = useAuthStore((s) => s.setCliente);

  useEffect(() => {
    const existingUser = localStorage.getItem("user");

    if (!existingUser) {
      const defaultUser = {
        nome: "Fábio",
        email: "fabio@gmail.com",
        telefone: "(11) 99999-9999",
        senha: "123456",
      };

      localStorage.setItem("user", JSON.stringify(defaultUser));
    }
  }, []);

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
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

      const user = JSON.parse(localStorage.getItem("user") || "null");

      if (!user || user.email !== email) {
        toast.error("Usuário não encontrado");
        return;
      }

      if (user.senha !== senha) {
        setErrors((prev) => ({
          ...prev,
          senha: "Senha incorreta",
        }));

        toast.error("Senha inválida");
        return;
      }

      setCliente({
        nome: user.nome || "Cliente",
        telefone: user.telefone || "(11) 99999-9999",
        email: user.email,
      });
      toast.success("Login realizado!");
      router.push(`/b/${slug}/agendar`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <div className="hidden lg:flex lg:w-1/2 bg-primary text-primary-foreground">
        <div className="flex flex-col justify-center items-center px-16">
          <h2 className="text-5xl text-center font-bold mb-6">
            Agende seus serviços com facilidade
          </h2>

          <p className="text-lg opacity-90 text-center">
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
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-semibold">
              Acesse sua conta
            </h1>
            <p className="text-muted-foreground">
              Entre para visualizar seus agendamentos e marcar novos horários.
            </p>
          </div>

          <form className="space-y-4" onSubmit={handleContinue}>
            <div className="space-y-1.5">
              <p className="text-sm text-muted-foreground">E-Mail</p>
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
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
                onClick={() => router.push("/recuperar-senha")}
                className="text-sm text-primary cursor-pointer text-end hover:underline"
              >
                Esqueci minha senha
              </button>
            </div>

            <Button className="w-full h-11 cursor-pointer" type="submit" disabled={loading}>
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

            <Button
              type="button"
              variant="outline"
              className="w-full h-11 cursor-pointer"
              onClick={() => router.push("/cadastro")}
            >
              <UserPlus className="h-4 w-4" />
              Criar minha conta
            </Button>

            <Button
              type="button"
              variant="ghost"
              className="w-full h-10 cursor-pointer text-muted-foreground"
              onClick={() => router.push(`/b/${slug}/agendar`)}
            >
              Agendar sem login
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
