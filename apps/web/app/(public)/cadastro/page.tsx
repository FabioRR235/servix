"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { z } from "zod";
import Image from "next/image";
import { Loader2, UserPlus, LogIn, Eye, EyeOff } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { toast } from "sonner";

type Errors = {
  telefone?: string;
  nome?: string;
  email?: string;
  senha?: string;
  confirmaSenha?: string;
};

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);

  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 7) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

const cadastroSchema = z
  .object({
    nome: z.string().min(1, "Digite seu nome completo."),

    email: z
      .string()
      .min(1, "Digite seu e-mail.")
      .email("Digite um e-mail válido."),

    telefone: z
      .string()
      .min(1, "Digite seu telefone.")
      .refine((value) => value.replace(/\D/g, "").length === 11, {
        message: "Digite um telefone válido.",
      }),

    senha: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),

    confirmaSenha: z.string().min(1, "Confirme sua senha."),
  })
  .refine((data) => data.senha === data.confirmaSenha, {
    message: "As senhas não coincidem",
    path: ["confirmaSenha"],
  });

export default function CadastroPage() {
  const router = useRouter();

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmaSenha, setConfirmaSenha] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [errors, setErrors] = useState<Errors>({});

  async function handleContinue(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      setLoading(true);
      setErrors({});

      const cadastroResult = cadastroSchema.safeParse({
        nome,
        email,
        telefone,
        senha,
        confirmaSenha,
      });

      if (!cadastroResult.success) {
        const fieldErrors = cadastroResult.error.flatten().fieldErrors;

        setErrors({
          nome: fieldErrors.nome?.[0],
          email: fieldErrors.email?.[0],
          telefone: fieldErrors.telefone?.[0],
          senha: fieldErrors.senha?.[0],
          confirmaSenha: fieldErrors.confirmaSenha?.[0],
        });

        toast.error("Verifique os campos obrigatórios.");

        return;
      }

      const user = {
        nome,
        email,
        telefone: telefone.replace(/\D/g, ""),
        senha,
      };

      localStorage.setItem("user", JSON.stringify(user));

      toast.success("Conta criada com sucesso!");

      router.push("/agendar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Lado esquerdo */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary text-white">
        <div className="flex flex-col justify-center items-center px-16">
          <h2 className="text-5xl text-center font-bold mb-6">
            Seu próximo horário está a poucos passos
          </h2>

          <p className="text-lg opacity-90 text-center max-w-md">
            Crie sua conta gratuitamente e tenha acesso rápido aos seus
            agendamentos, histórico de atendimentos e novidades.
          </p>

          <Image
            width={500}
            height={500}
            src="/cadastro-destaque.svg"
            alt="Cadastro"
            className="mt-10 max-w-md"
          />
        </div>
      </div>

      {/* Lado direito */}
      <div className="flex w-full items-center justify-center px-6 py-10 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="space-y-2 mb-6">
            <h1 className="text-3xl font-bold">Crie sua conta</h1>

            <p className="text-muted-foreground">
              Cadastre-se para agendar serviços e acompanhar seus horários.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleContinue}>
            {/* Nome */}
            <div className="space-y-1.5">
              <p className="text-sm text-muted-foreground">Nome completo</p>

              <FormField>
                <Input
                  className="h-11"
                  value={nome}
                  placeholder="Digite seu nome"
                  onChange={(e) => {
                    setNome(e.target.value);

                    setErrors((prev) => ({
                      ...prev,
                      nome: undefined,
                    }));
                  }}
                />
              </FormField>

              {errors.nome && (
                <p className="text-sm text-red-500">{errors.nome}</p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <p className="text-sm text-muted-foreground">E-mail</p>

              <FormField>
                <Input
                  className="h-11"
                  type="email"
                  value={email}
                  placeholder="exemplo@email.com"
                  onChange={(e) => {
                    setEmail(e.target.value);

                    setErrors((prev) => ({
                      ...prev,
                      email: undefined,
                    }));
                  }}
                />
              </FormField>

              {errors.email && (
                <p className="text-sm text-red-500">{errors.email}</p>
              )}
            </div>

            {/* Telefone */}
            <div className="space-y-1.5">
              <p className="text-sm text-muted-foreground">Telefone</p>

              <FormField>
                <Input
                  className="h-11"
                  type="tel"
                  value={telefone}
                  placeholder="(11) 99999-9999"
                  onChange={(e) => {
                    setTelefone(formatPhone(e.target.value));

                    setErrors((prev) => ({
                      ...prev,
                      telefone: undefined,
                    }));
                  }}
                />
              </FormField>

              {errors.telefone && (
                <p className="text-sm text-red-500">{errors.telefone}</p>
              )}
            </div>

            {/* Senhas */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <p className="text-sm text-muted-foreground">Senha</p>

                <div className="relative">
                  <Input
                    className="h-11"
                    type={showPassword ? "text" : "password"}
                    value={senha}
                    placeholder="Senha"
                    onChange={(e) => {
                      setSenha(e.target.value);

                      setErrors((prev) => ({
                        ...prev,
                        senha: undefined,
                      }));
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {errors.senha && (
                  <p className="text-sm text-red-500">{errors.senha}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="text-sm text-muted-foreground">Confirmar senha</p>

                <div className="relative">
                  <Input
                    className="h-11"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmaSenha}
                    placeholder="Confirme"
                    onChange={(e) => {
                      setConfirmaSenha(e.target.value);

                      setErrors((prev) => ({
                        ...prev,
                        confirmaSenha: undefined,
                      }));
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>

                {errors.confirmaSenha && (
                  <p className="text-sm text-red-500">{errors.confirmaSenha}</p>
                )}
              </div>
            </div>

            <Button className="w-full h-11" type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Criando conta...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Criar conta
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
                  Continuar com Google
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full h-11"
              onClick={() => router.push("/login")}
            >
              <LogIn className="h-4 w-4" />
              Já tenho uma conta
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}