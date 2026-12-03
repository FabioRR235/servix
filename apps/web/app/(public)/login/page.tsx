"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

  useEffect(() => {
    const existingUser = localStorage.getItem("user");

    if (!existingUser) {
      const defaultUser = {
        nome: "Fábio",
        email: "fabio@gmail.com",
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

      toast.success("Login realizado!");
      router.push("/agendar");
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
                onClick={() => router.push("/recuperar-senha")}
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

            <Button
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
