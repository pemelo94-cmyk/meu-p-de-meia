import { useEffect, useState } from "react";
import { Download, Share, Smartphone, PlusSquare } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaInstallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PwaInstallDialog({ open, onOpenChange }: PwaInstallDialogProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    function handleBeforeInstall(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  async function handleNativeInstall() {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } finally {
      setInstalling(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Smartphone className="size-5 text-primary" />
            Instalar Poupa+ no telemóvel
          </DialogTitle>
          <DialogDescription>
            Adiciona o Poupa+ ao ecrã principal para abrires em ecrã inteiro como uma aplicação.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          {deferredPrompt && (
            <Button onClick={handleNativeInstall} disabled={installing} className="w-full gap-2">
              <Download className="size-4" />
              {installing ? "A preparar instalação..." : "Instalar Poupa+ agora"}
            </Button>
          )}

          <div className="rounded-lg border bg-secondary/40 p-3.5">
            <p className="font-semibold text-foreground">iPhone / iPad (Safari)</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-muted-foreground">
              <li>Abre o Poupa+ no navegador Safari.</li>
              <li className="flex items-center gap-1.5">
                <span>Toca no botão</span>
                <Share className="inline size-3.5 text-primary" />
                <strong className="text-foreground">Partilhar</strong> na barra inferior.
              </li>
              <li className="flex items-center gap-1.5">
                <span>Seleciona</span>
                <PlusSquare className="inline size-3.5 text-primary" />
                <strong className="text-foreground">Adicionar ao ecrã principal</strong> e confirma.
              </li>
            </ol>
          </div>

          <div className="rounded-lg border bg-secondary/40 p-3.5">
            <p className="font-semibold text-foreground">Android (Chrome)</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-muted-foreground">
              <li>Abre o Poupa+ no Google Chrome.</li>
              <li>
                Toca no menu <strong className="text-foreground">⋮</strong> no canto superior direito.
              </li>
              <li>
                Escolhe <strong className="text-foreground">Instalar aplicação</strong> ou{" "}
                <strong className="text-foreground">Adicionar ao ecrã principal</strong>.
              </li>
            </ol>
          </div>

          <p className="text-xs text-muted-foreground">
            Nota: o modo offline e o service worker ficam ativos quando a aplicação estiver publicada.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}