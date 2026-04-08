"use client";

import { useEffect, useState, useRef } from "react";
import axios from "axios";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Wifi, WifiOff, Loader2, RefreshCw, QrCode, Trash2 } from "lucide-react";
import Image from "next/image";

interface WhatsAppConfig {
  instanceName: string;
  isConnected: boolean;
  phoneNumber: string | null;
  qrCode: string | null;
}

export function WhatsAppSettings({ clinicSlug }: { clinicSlug: string }) {
  const [config, setConfig] = useState<WhatsAppConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadConfig();
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  async function loadConfig() {
    setLoading(true);
    try {
      const { data } = await axios.get(`/api/v1/${clinicSlug}/settings/whatsapp`);
      setConfig(data);
      if (data && !data.isConnected) startPolling();
    } catch {
      setConfig(null);
    } finally {
      setLoading(false);
    }
  }

  function startPolling() {
    if (pollRef.current) clearInterval(pollRef.current);
    setPolling(true);
    pollRef.current = setInterval(async () => {
      try {
        const { data } = await axios.get(`/api/v1/${clinicSlug}/settings/whatsapp/qr`);
        if (data.isConnected) {
          setConfig((p) => p ? { ...p, isConnected: true, phoneNumber: data.phoneNumber } : p);
          setQrCode(null);
          setPolling(false);
          if (pollRef.current) clearInterval(pollRef.current);
          toast.success("WhatsApp conectado com sucesso!");
        } else {
          setQrCode(data.qrCode);
        }
      } catch {}
    }, 3000);
  }

  async function setupWhatsApp() {
    setConnecting(true);
    try {
      const { data } = await axios.post(`/api/v1/${clinicSlug}/settings/whatsapp`);
      setConfig(data);
      startPolling();
      toast.info("Instância criada! Escaneie o QR Code com o WhatsApp");
    } catch (err: any) {
      toast.error(getErrorMessage(err.response?.data?.error, "Erro ao configurar WhatsApp"));
    } finally {
      setConnecting(false);
    }
  }

  async function disconnectWhatsApp() {
    if (!confirm("Deseja desconectar o WhatsApp? As conversas serão mantidas.")) return;
    try {
      await axios.delete(`/api/v1/${clinicSlug}/settings/whatsapp`);
      setConfig(null);
      setQrCode(null);
      setPolling(false);
      if (pollRef.current) clearInterval(pollRef.current);
      toast.success("WhatsApp desconectado");
    } catch {
      toast.error("Erro ao desconectar");
    }
  }

  async function refreshQR() {
    try {
      const { data } = await axios.get(`/api/v1/${clinicSlug}/settings/whatsapp/qr`);
      if (data.qrCode) setQrCode(data.qrCode);
      if (data.isConnected) {
        setConfig((p) => p ? { ...p, isConnected: true, phoneNumber: data.phoneNumber } : p);
        setQrCode(null);
      }
    } catch {
      toast.error("Erro ao atualizar QR Code");
    }
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;
  }

  return (
    <div className="max-w-xl space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            {config?.isConnected ? (
              <><Wifi className="h-5 w-5 text-emerald-500" /> WhatsApp Conectado</>
            ) : (
              <><WifiOff className="h-5 w-5 text-slate-400" /> WhatsApp Desconectado</>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {config?.isConnected && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-emerald-800">Conectado</p>
                {config.phoneNumber && (
                  <p className="text-sm text-emerald-600">+{config.phoneNumber}</p>
                )}
              </div>
              <Badge className="bg-emerald-100 text-emerald-700">Online</Badge>
            </div>
          )}

          {!config && (
            <div className="text-center py-4 space-y-3">
              <p className="text-sm text-slate-600">
                Configure o WhatsApp para receber e enviar mensagens através do CRM.
              </p>
              <Button onClick={setupWhatsApp} disabled={connecting}>
                {connecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <QrCode className="mr-2 h-4 w-4" />
                Conectar WhatsApp
              </Button>
            </div>
          )}

          {config && !config.isConnected && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Escaneie o QR Code abaixo com o WhatsApp no seu celular.
              </p>
              {(qrCode ?? config.qrCode) ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden">
                    <Image
                      src={qrCode ?? config.qrCode!}
                      alt="QR Code WhatsApp"
                      width={240}
                      height={240}
                      unoptimized
                    />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    {polling && <Loader2 className="h-3 w-3 animate-spin" />}
                    {polling ? "Aguardando conexão..." : ""}
                    <Button size="sm" variant="ghost" onClick={refreshQR} className="h-7 text-xs">
                      <RefreshCw className="h-3 w-3 mr-1" /> Atualizar QR
                    </Button>
                  </div>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={refreshQR}>
                  <QrCode className="h-4 w-4 mr-1" /> Gerar QR Code
                </Button>
              )}
            </div>
          )}

          {config && (
            <div className="pt-2 border-t">
              <Button
                variant="destructive"
                size="sm"
                onClick={disconnectWhatsApp}
              >
                <Trash2 className="h-4 w-4 mr-1" /> Desconectar WhatsApp
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
