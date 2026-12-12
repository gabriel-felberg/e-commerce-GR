"use client";

import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import { Icon } from "./icon";
import { getSupabaseClient, supabaseSetupMessage } from "../lib/supabase-client";
import { useToast } from "./toast-provider";
import {
  digitsOnly,
  formatBrazilianPhone,
  isValidBrazilianPhone,
  isValidEmail,
} from "../lib/customer-validation";
import {
  loadSupabaseProfile,
  type SupabaseProfile,
} from "../lib/supabase-persistence";

export type CustomerProfile = {
  email: string;
  name: string;
  phone: string;
  role: SupabaseProfile["role"];
  location: {
    latitude: number;
    longitude: number;
  };
};

type AccountDialogProps = {
  open: boolean;
  profile: CustomerProfile | null;
  adminOnly?: boolean;
  notice?: string;
  onAdminAccess: () => Promise<void>;
  onClose: () => void;
  onProfileChange: (profile: CustomerProfile | null) => void;
};

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return "";
}

export function AccountDialog({
  open,
  profile,
  adminOnly = false,
  notice = "",
  onAdminAccess,
  onClose,
  onProfileChange,
}: AccountDialogProps) {
  const notify = useToast();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [location, setLocation] = useState<CustomerProfile["location"] | null>(null);
  const [phone, setPhone] = useState("");
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);

  useEffect(() => {
    if (notice) notify(notice, "error");
  }, [notice, notify]);

  if (!open) return null;

  function captureLocation() {
    if (!navigator.geolocation) {
      notify("Este navegador não oferece acesso à localização.", "error");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation({ latitude: coords.latitude, longitude: coords.longitude });
        setLocating(false);
        notify("Localização capturada.", "success");
      },
      (error) => {
        const messages: Record<number, string> = {
          1: "Permita o acesso à localização no navegador para continuar.",
          2: "Não foi possível determinar sua localização. Tente novamente.",
          3: "A localização demorou demais. Tente novamente.",
        };
        notify(messages[error.code] ?? "Não foi possível acessar sua localização.", "error");
        setLocating(false);
      },
    );
  }

  function toCustomerAccount(profile: SupabaseProfile): CustomerProfile {
    if (profile.latitude === null || profile.longitude === null) {
      throw new Error("O cadastro não possui localização GPS. Entre em contato com a loja.");
    }

    return {
      email: profile.email,
      name: profile.name,
      phone: profile.phone,
      location: {
        latitude: profile.latitude,
        longitude: profile.longitude,
      },
      role: profile.role,
    };
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const phoneValue = String(formData.get("phone") ?? "").trim();
    if (!name || !phoneValue) {
      notify("Preencha nome e telefone.", "error");
      return;
    }

    const email = String(formData.get("email")).trim().toLowerCase();
    if (!isValidEmail(email)) {
      notify("Informe um endereço de e-mail válido.", "error");
      return;
    }
    if (!isValidBrazilianPhone(phoneValue)) {
      notify("Informe um telefone brasileiro válido com DDD.", "error");
      return;
    }
    const password = String(formData.get("password"));
    if (password.length < 8) {
      notify("A senha deve ter pelo menos 8 caracteres.", "error");
      return;
    }

    if (!location) {
      notify("Use o botão para informar sua localização por GPS.", "error");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      notify(supabaseSetupMessage, "error");
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            name,
            phone: digitsOnly(phoneValue),
            latitude: location.latitude,
            longitude: location.longitude,
          },
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error("O Supabase não retornou o usuário criado.");
      if (!data.session) {
        notify("Cadastro criado. Confirme seu e-mail para entrar na conta.", "success");
        return;
      }

      const profile = toCustomerAccount(await loadSupabaseProfile(data.user.id));
      onProfileChange(profile);
      notify("Conta criada com sucesso.", "success");
    } catch (error) {
      console.error("Não foi possível criar a conta no Supabase.", error);
      notify(getErrorMessage(error) || "Não foi possível criar a conta.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email")).trim().toLowerCase();
    if (!isValidEmail(email)) {
      notify("Informe um endereço de e-mail válido.", "error");
      return;
    }

    const password = String(formData.get("password"));
    if (!password) {
      notify("Informe sua senha.", "error");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      notify(supabaseSetupMessage, "error");
      return;
    }

    setSaving(true);
    let authenticated = false;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        const code = "code" in error ? String(error.code).toLowerCase() : "";
        const description = `${error.message} ${code}`.toLowerCase().replace(/_/g, " ");
        if (description.includes("email not confirmed")) {
          notify("Seu e-mail ainda não foi confirmado. Use ou reenvie o link de confirmação.", "error");
        } else if (
          code === "invalid_credentials" ||
          description.includes("invalid login credentials")
        ) {
          notify("E-mail ou senha incorretos.", "error");
        } else {
          notify(error.message || "Não foi possível autenticar sua conta. Tente novamente.", "error");
        }
        return;
      }
      if (!data.user) throw new Error("O Supabase não retornou o usuário autenticado.");

      authenticated = true;
      const supabaseProfile = await loadSupabaseProfile(data.user.id);
      if (supabaseProfile.role === "admin") {
        await onAdminAccess();
        notify("Acesso administrativo autorizado.", "success");
      } else if (adminOnly) {
        notify("Esta conta não tem permissão para abrir o painel administrativo.", "error");
        return;
      } else {
        onProfileChange(toCustomerAccount(supabaseProfile));
        notify("Login realizado com sucesso.", "success");
      }
    } catch (error) {
      console.error("Não foi possível entrar na conta.", error);
      const message = getErrorMessage(error);
      notify(
        authenticated
          ? `Senha aceita, mas não foi possível carregar o acesso: ${message || "tente novamente."}`
          : message || "Não foi possível entrar na conta.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleResendConfirmation(event: MouseEvent<HTMLButtonElement>) {
    const form = event.currentTarget.form;
    if (!form) {
      notify("Não foi possível ler o formulário. Recarregue a página.", "error");
      return;
    }

    const emailValue = new FormData(form).get("email");
    const email = typeof emailValue === "string" ? emailValue.trim().toLowerCase() : "";
    if (!email) {
      notify("Informe seu e-mail para reenviar a confirmação.", "error");
      return;
    }
    if (!isValidEmail(email)) {
      notify("Informe um endereço de e-mail válido.", "error");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      notify(supabaseSetupMessage, "error");
      return;
    }

    setResendingConfirmation(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      notify("Se houver um cadastro pendente para esse e-mail, enviaremos um novo link.", "info");
    } catch (error) {
      console.error("Não foi possível reenviar a confirmação do cadastro.", error);
      notify(
        error instanceof Error
          ? error.message
          : "Não foi possível reenviar o link de confirmação.",
        "error",
      );
    } finally {
      setResendingConfirmation(false);
    }
  }

  async function handleSignOut() {
    const supabase = getSupabaseClient();
    if (!supabase) {
      notify(supabaseSetupMessage, "error");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      onProfileChange(null);
      setMode("login");
      notify("Você saiu da sua conta.", "success");
    } catch (error) {
      console.error("Não foi possível encerrar a sessão.", error);
      notify(error instanceof Error ? error.message : "Não foi possível sair da conta.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function openAdminPanel() {
    setSaving(true);
    try {
      await onAdminAccess();
      notify("Acesso administrativo autorizado.", "success");
      onClose();
    } catch (error) {
      console.error("Não foi possível abrir o painel administrativo.", error);
      notify(
        error instanceof Error ? error.message : "Não foi possível abrir o painel administrativo.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="account-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="account-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-title"
      >
        <div className="account-dialog-header">
          <div>
            <span className="account-kicker">GR AÇAÍ · SUA CONTA</span>
            <h2 id="account-title">
              {profile
                ? "Olá, " + profile.name
                : adminOnly
                  ? "Acesso administrativo"
                  : mode === "register"
                    ? "Criar cadastro"
                    : "Entrar"}
            </h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar">
            <Icon name="close" />
          </button>
        </div>

        {profile ? (
          <div className="account-profile">
            <p>Seu cadastro está ativo nesta sessão.</p>
            <dl>
              <div><dt>E-mail</dt><dd>{profile.email}</dd></div>
              <div><dt>Telefone</dt><dd>{formatBrazilianPhone(profile.phone)}</dd></div>
              <div>
                <dt>Localização GPS</dt>
                <dd>{profile.location.latitude.toFixed(5)}, {profile.location.longitude.toFixed(5)}</dd>
              </div>
            </dl>
            {profile.role === "admin" && (
              <button
                className="account-secondary-button"
                type="button"
                onClick={() => void openAdminPanel()}
                disabled={saving}
              >
                {saving ? "Abrindo painel..." : "Entrar no painel administrativo"}
              </button>
            )}
            <button
              className="account-secondary-button"
              type="button"
              onClick={() => void handleSignOut()}
              disabled={saving}
            >
              {saving ? "Saindo..." : "Sair da conta"}
            </button>
          </div>
        ) : (
          <>
            <form
              id="account-auth-form"
              className="account-form"
              noValidate
              onSubmit={mode === "register" ? handleRegister : handleLogin}
            >
              {mode === "register" && (
                <>
                  <label>
                    Nome
                    <input name="name" autoComplete="name" placeholder="Seu nome completo" required />
                  </label>
                  <label>
                    Telefone
                    <input
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={15}
                      placeholder="(27) 99999-9999"
                      value={phone}
                      onChange={(event) => setPhone(formatBrazilianPhone(event.currentTarget.value))}
                      required
                    />
                  </label>
                </>
              )}
              <label>
                E-mail
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@email.com"
                  required
                />
              </label>
              <label>
                Senha
                <input
                  name="password"
                  type="password"
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  minLength={mode === "register" ? 8 : undefined}
                  placeholder={mode === "register" ? "Mínimo de 8 caracteres" : "Sua senha"}
                  required
                />
              </label>
              {mode === "register" && (
                <div className="account-location">
                  <span>Localização</span>
                  <button
                    className="account-location-button"
                    type="button"
                    onClick={captureLocation}
                    disabled={locating}
                  >
                    <Icon name="pin" size={17} />
                    {locating
                      ? "Buscando localização..."
                      : location
                        ? "GPS capturado"
                        : "Usar minha localização"}
                  </button>
                  {location && (
                    <small>
                      {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
                    </small>
                  )}
                </div>
              )}
              <button
                className="checkout-button"
                type="submit"
                disabled={saving || resendingConfirmation}
              >
                {saving
                  ? "Conectando..."
                  : mode === "register"
                    ? "Criar minha conta"
                    : "Entrar"}
                <Icon name="arrow" size={18} />
              </button>
            </form>
            {mode === "login" && (
              <button
                className="account-resend-button"
                type="button"
                form="account-auth-form"
                onClick={(event) => void handleResendConfirmation(event)}
                disabled={saving || resendingConfirmation}
              >
                {resendingConfirmation ? "Enviando link..." : "Reenviar confirmação de e-mail"}
              </button>
            )}
            {!adminOnly && (
              <p className="account-switch">
                {mode === "register" ? "Já tem cadastro?" : "Ainda não tem cadastro?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "register" ? "login" : "register");
                  }}
                >
                  {mode === "register" ? "Entrar" : "Criar conta"}
                </button>
              </p>
            )}
            <p className="account-demo-note">
              {adminOnly
                ? "Entre com a conta que possui permissão administrativa."
                : "Contas e senhas são gerenciadas pelo Supabase Auth. O painel exige uma conta com permissão administrativa."}
            </p>
          </>
        )}
      </section>
    </div>
  );
}
