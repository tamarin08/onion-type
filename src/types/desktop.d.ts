export {};
declare global {
  interface Window {
    onionDesktop?: {
      getFullscreen(): Promise<boolean>;
      setFullscreen(value: boolean): Promise<boolean>;
      onFullscreenChange(callback: (value: boolean) => void): () => void;
      savePdf(id: string, title: string, layer: string): Promise<{ canceled: boolean }>;
    };
  }
}
