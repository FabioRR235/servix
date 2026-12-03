"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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