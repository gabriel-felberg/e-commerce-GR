"use client";

import { useState, type FormEvent, type MouseEvent } from "react";
import { Icon } from "./icon";
import { getSupabaseClient, supabaseSetupMessage } from "../lib/supabase-client";
import {
  loadSupabaseProfile,
  type SupabaseProfile,
} from "../lib/supabase-persistence";

export type CustomerProfile = {
  email: string;
  name: string;
  phone: string;
  location: {
    latitude: number;
    longitude: number;
  };
};

type CustomerAccount = CustomerProfile & {
  role: SupabaseProfile["role"];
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

export function AccountDialog({
  open,
  profile,
  adminOnly = false,
  notice = "",
  onAdminAccess,
  onClose,
  onProfileChange,
}: AccountDialogProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [location, setLocation] = useState<CustomerProfile["location"] | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  if (!open) return null;

  function captureLocation() {
    setMessage("");
    if (!navigator.geolocation) {
      setMessage("Este navegador não oferece acesso à localização.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation({ latitude: coords.latitude, longitude: coords.longitude });
        setLocating(false);
      },
      (error) => {
        const messages: Record<number, string> = {
          1: "Permita o acesso à localização no navegador para continuar.",
          2: "Não foi possível determinar sua localização. Tente novamente.",
          3: "A localização demorou demais. Tente novamente.",
        };
        setMessage(messages[error.code] ?? "Não foi possível acessar sua localização.");
        setLocating(false);
      },
    );
  }

  function toCustomerAccount(profile: SupabaseProfile): CustomerAccount {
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
    if (!location) {
      setMessage("Use o botão para informar sua localização por GPS.");
      return;
    }

    const name = String(formData.get("name")).trim();
    const phone = String(formData.get("phone")).trim();
    if (!name || !phone) {
      setMessage("Informe seu nome e telefone.");
      return;
    }

    const email = String(formData.get("email")).trim().toLowerCase();
    const password = String(formData.get("password"));
    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage(supabaseSetupMessage);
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
            phone,
            latitude: location.latitude,
            longitude: location.longitude,
          },
        },
      });
      if (error) throw error;
      if (!data.user) throw new Error("O Supabase não retornou o usuário criado.");
      if (!data.session) {
        setMessage("Cadastro criado. Confirme seu e-mail para entrar na conta.");
        return;
      }

      const profile = toCustomerAccount(await loadSupabaseProfile(data.user.id));
      onProfileChange(profile);
      setMessage("");
    } catch (error) {
      console.error("Não foi possível criar a conta no Supabase.", error);
      setMessage(error instanceof Error ? error.message : "Não foi possível criar a conta.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email")).trim().toLowerCase();
    const password = String(formData.get("password"));
    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage(supabaseSetupMessage);
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        const code = "code" in error ? String(error.code).toLowerCase() : "";
        const description = `${error.message} ${code}`.toLowerCase().replace(/_/g, " ");
        setMessage(
          description.includes("email not confirmed")
            ? "Seu e-mail ainda não foi confirmado. Use ou reenvie o link de confirmação."
            : "E-mail ou senha incorretos.",
        );
        return;
      }
      if (!data.user) throw new Error("O Supabase não retornou o usuário autenticado.");

      const supabaseProfile = await loadSupabaseProfile(data.user.id);
      if (supabaseProfile.role === "admin") {
        await onAdminAccess();
        onClose();
      } else if (adminOnly) {
        setMessage("Esta conta não tem permissão para abrir o painel administrativo.");
        return;
      } else {
        onProfileChange(toCustomerAccount(supabaseProfile));
      }
      setMessage("");
    } catch (error) {
      console.error("Não foi possível entrar na conta.", error);
      setMessage(error instanceof Error ? error.message : "Não foi possível entrar na conta.");
    } finally {
      setSaving(false);
    }
  }

  async function handleResendConfirmation(event: MouseEvent<HTMLButtonElement>) {
    const form = event.currentTarget.form;
    if (!form) {
      setMessage("Não foi possível ler o formulário. Recarregue a página.");
      return;
    }

    const emailValue = new FormData(form).get("email");
    const email = typeof emailValue === "string" ? emailValue.trim().toLowerCase() : "";
    if (!email) {
      setMessage("Informe seu e-mail para reenviar a confirmação.");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage(supabaseSetupMessage);
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      setMessage("Se houver um cadastro pendente para esse e-mail, enviaremos um novo link.");
    } catch (error) {
      console.error("Não foi possível reenviar a confirmação do cadastro.", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível reenviar o link de confirmação.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setMessage(supabaseSetupMessage);
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      onProfileChange(null);
      setMode("login");
      setMessage("");
    } catch (error) {
      console.error("Não foi possível encerrar a sessão.", error);
      setMessage(error instanceof Error ? error.message : "Não foi possível sair da conta.");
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
              <div><dt>Telefone</dt><dd>{profile.phone}</dd></div>
              <div>
                <dt>Localização GPS</dt>
                <dd>{profile.location.latitude.toFixed(5)}, {profile.location.longitude.toFixed(5)}</dd>
              </div>
            </dl>
            {message && <p className="account-message" role="alert">{message}</p>}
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
            {notice && <p className="account-message" role="alert">{notice}</p>}
            <form
              className="account-form"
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
                      autoComplete="tel"
                      placeholder="(27) 99999-9999"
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
              {message && <p className="account-message" role="alert">{message}</p>}
              <button className="checkout-button" type="submit" disabled={saving}>
                {saving
                  ? "Conectando..."
                  : mode === "register"
                    ? "Criar minha conta"
                    : "Entrar"}
                <Icon name="arrow" size={18} />
              </button>
              {mode === "login" && (
                <button
                  className="account-secondary-button"
                  type="button"
                  onClick={(event) => void handleResendConfirmation(event)}
                  disabled={saving}
                >
                  {saving ? "Enviando link..." : "Reenviar confirmação de e-mail"}
                </button>
              )}
            </form>
            {!adminOnly && (
              <p className="account-switch">
                {mode === "register" ? "Já tem cadastro?" : "Ainda não tem cadastro?"}{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "register" ? "login" : "register");
                    setMessage("");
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
