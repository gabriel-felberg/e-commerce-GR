"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AccountDialog } from "./account-dialog";
import { AdminPanel } from "./admin-panel";
import { type AdminStoreData, type WhatsAppRequest } from "../lib/admin-data";
import {
  loadAdminDataAndMigrateLocal,
  saveSupabaseStorefront,
} from "../lib/supabase-persistence";
import { getSupabaseClient, supabaseSetupMessage } from "../lib/supabase-client";
import { useToast } from "./toast-provider";

export function AdminRoute() {
  const router = useRouter();
  const notify = useToast();
  const supabase = getSupabaseClient();
  const [store, setStore] = useState<AdminStoreData | null>(null);
  const [requests, setRequests] = useState<WhatsAppRequest[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [notice, setNotice] = useState(supabase ? "" : supabaseSetupMessage);
  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    let active = true;
    if (!supabase) return;
    const client = supabase;

    async function restoreAdminSession() {
      try {
        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        if (!data.session) return;

        const adminData = await loadAdminDataAndMigrateLocal();
        if (active) {
          setStore(adminData.store);
          setRequests(adminData.requests);
        }
      } catch (error) {
        console.error("Não foi possível restaurar o acesso administrativo.", error);
        if (active) {
          setNotice(
            error instanceof Error
              ? error.message
              : "Não foi possível validar o acesso administrativo.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void restoreAdminSession();
    return () => {
      active = false;
    };
  }, [supabase]);

  async function openAdminPanel() {
    const adminData = await loadAdminDataAndMigrateLocal();
    setStore(adminData.store);
    setRequests(adminData.requests);
    setNotice("");
    setStorageError("");
  }

  async function saveAdminStore(nextStore: AdminStoreData) {
    try {
      await saveSupabaseStorefront(nextStore);
      setStore(nextStore);
      setStorageError("");
      return true;
    } catch (error) {
      console.error("Não foi possível salvar as configurações administrativas.", error);
      setStorageError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar as alterações no Supabase.",
      );
      return false;
    }
  }

  async function logoutAdmin() {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setStorageError(supabaseSetupMessage);
      return;
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setStore(null);
      setRequests([]);
      setNotice("");
      setStorageError("");
      notify("Sessão administrativa encerrada.", "success");
    } catch (error) {
      console.error("Não foi possível encerrar a sessão administrativa.", error);
      setStorageError("Não foi possível encerrar a sessão. Tente novamente.");
    }
  }

  if (loading) {
    return (
      <div className="account-backdrop">
        <p className="account-message" role="status">Verificando acesso administrativo...</p>
      </div>
    );
  }

  return (
    <>
      <AccountDialog
        open={!store}
        profile={null}
        adminOnly
        notice={notice}
        onAdminAccess={openAdminPanel}
        onClose={() => router.push("/")}
        onProfileChange={() => setNotice("Use a página inicial para acessar uma conta de cliente.")}
      />
      {store && (
        <AdminPanel
          data={store}
          requests={requests}
          storageError={storageError}
          onClose={() => router.push("/")}
          onLogout={logoutAdmin}
          onSave={saveAdminStore}
        />
      )}
    </>
  );
}
