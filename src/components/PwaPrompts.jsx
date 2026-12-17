import React, { useEffect, useState } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

export default function PwaPrompts() {
  // Versão nova que já estava esperando de uma abertura anterior: o aviso só aparece
  // sozinho na primeira vez, então conferimos a cada abertura para não ficar preso na versão antiga.
  const [waitingFromBefore, setWaitingFromBefore] = useState(false);
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const check = () => {
        if (registration.waiting && navigator.serviceWorker.controller) setWaitingFromBefore(true);
      };
      check();
      // versão nova que termina de baixar depois da conferência: o aviso aparece assim que ela fica pronta
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => { if (worker.state === "installed") check(); });
      });
      const lookForUpdate = () => {
        if (navigator.onLine === false) return;
        registration.update().then(check).catch(() => {});
      };
      // Procura versão nova logo ao abrir, ao voltar para o app (ou para a janela) e a cada 5 minutos com o app aberto.
      lookForUpdate();
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") lookForUpdate(); });
      window.addEventListener("focus", lookForUpdate);
      window.addEventListener("online", lookForUpdate);
      setInterval(lookForUpdate, 5 * 60 * 1000);
    },
    onRegisterError(error) {
      console.error("Não foi possível registrar o service worker da Central.", error);
    },
  });
  const showRefresh = needRefresh || waitingFromBefore;
  const refresh = () => {
    // Recarrega quando a versão nova assumir (necessário quando o aviso veio da conferência acima).
    navigator.serviceWorker?.addEventListener("controllerchange", () => window.location.reload(), { once: true });
    updateServiceWorker(true);
  };
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installHint, setInstallHint] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches
      || window.navigator.standalone === true;
    setIsStandalone(standalone);
    const onBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  }, []);

  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const showInstall = !isStandalone && (installPrompt || isIos);

  const install = async () => {
    if (!installPrompt) {
      setInstallHint((value) => !value);
      return;
    }
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div className="pwa-prompts" aria-live="polite">
      {showRefresh && (
        <div className="pwa-prompt">
          <span>Nova versão disponível, atualizar</span>
          <button type="button" onClick={refresh}>Atualizar</button>
        </div>
      )}
      {showInstall && (
        <div className="pwa-prompt">
          <span>{installHint ? "No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início." : "Instale a Central no seu celular."}</span>
          <button type="button" onClick={install}>{installHint ? "Entendi" : "Instalar app"}</button>
        </div>
      )}
    </div>
  );
}
