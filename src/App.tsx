/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import Editor from '@monaco-editor/react';
import { convertCssToJavaFX } from './utils/cssConverter';
import { Copy, Download, Play, CheckCircle2, AlertCircle, AlertTriangle } from 'lucide-react';

export default function App() {
  const [inputCss, setInputCss] = useState(`body {
  background-color: #f0f0f0;
  font-family: Arial, sans-serif;
  margin: 0;
  padding: 0;
}

@media (max-width: 600px) {
  body {
    background-color: #ffffff;
  }
}

.button {
  border: 1px solid black;
  color: var(--primary-color);
}`);
  const [outputCss, setOutputCss] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isValid, setIsValid] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isUnsupported, setIsUnsupported] = useState(false);

  const handleEditorChange = (value: string | undefined) => {
    setInputCss(value || '');
    setError(null);
    setIsValid(false);
    setIsUnsupported(false);
  };

  const handleValidate = () => {
    try {
      // Basic validation by parsing
      const result = convertCssToJavaFX(inputCss);
      setIsValid(true);
      setError(null);
      setIsUnsupported(inputCss.trim().length > 0 && result.trim().length === 0);
    } catch (e: any) {
      setError(e.message);
      setIsValid(false);
      setIsUnsupported(false);
    }
  };

  const handleConvert = () => {
    try {
      const result = convertCssToJavaFX(inputCss);
      setOutputCss(result);
      setIsValid(true);
      setError(null);
      setIsUnsupported(inputCss.trim().length > 0 && result.trim().length === 0);
    } catch (e: any) {
      setError(e.message);
      setIsValid(false);
      setIsUnsupported(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(outputCss);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([outputCss], { type: 'text/css' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'styles.css';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans">
      <header className="border-b border-zinc-800 bg-zinc-900/50 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center font-bold text-white">
              FX
            </div>
            <h1 className="text-xl font-semibold tracking-tight">CSS to JavaFX Converter</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleValidate}
              className="px-4 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 text-sm font-medium transition-colors flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Validar
            </button>
            <button
              onClick={handleConvert}
              className="px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition-colors flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              Convertir
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2 h-[calc(100vh-8rem)]">
          <div className="flex items-center justify-between bg-zinc-900/50 p-3 rounded-t-xl border border-zinc-800 border-b-0">
            <h2 className="text-sm font-medium text-zinc-300 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              CSS Estándar (Entrada)
            </h2>
            {error && (
              <span className="text-xs text-red-400 flex items-center gap-1 bg-red-400/10 px-2 py-1 rounded">
                <AlertCircle className="w-3 h-3" />
                Error de sintaxis
              </span>
            )}
            {isValid && !error && (
              <span className="text-xs text-emerald-400 flex items-center gap-1 bg-emerald-400/10 px-2 py-1 rounded">
                <CheckCircle2 className="w-3 h-3" />
                Sintaxis válida
              </span>
            )}
          </div>
          <div className="flex-1 rounded-b-xl overflow-hidden border border-zinc-800 bg-zinc-900/50">
            <Editor
              height="100%"
              defaultLanguage="css"
              theme="vs-dark"
              value={inputCss}
              onChange={handleEditorChange}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: "'JetBrains Mono', monospace",
                padding: { top: 16 },
                scrollBeyondLastLine: false,
                smoothScrolling: true,
              }}
            />
          </div>
          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-mono whitespace-pre-wrap overflow-auto max-h-32">
              {error}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 h-[calc(100vh-8rem)]">
          <div className="flex items-center justify-between bg-zinc-900/50 p-3 rounded-t-xl border border-zinc-800 border-b-0">
            <h2 className="text-sm font-medium text-zinc-300 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
              JavaFX CSS (Salida)
            </h2>
            <div className="flex gap-2">
              <button
                onClick={handleCopy}
                disabled={!outputCss}
                className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Copiar al portapapeles"
              >
                {isCopied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                onClick={handleDownload}
                disabled={!outputCss}
                className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Descargar styles.css"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 rounded-b-xl overflow-hidden border border-zinc-800 bg-zinc-900/50 relative">
            {isUnsupported ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-red-950/10 z-10">
                <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4 border border-red-500/20">
                  <AlertTriangle className="w-8 h-8 text-red-500" />
                </div>
                <h3 className="text-lg font-semibold text-red-400 mb-2">Código Incompatible</h3>
                <p className="text-sm text-red-400/80 max-w-md">
                  El código CSS proporcionado no contiene propiedades compatibles con JavaFX. 
                  Las propiedades utilizadas (como grid, flexbox avanzado o posicionamiento web) no tienen equivalente directo.
                </p>
              </div>
            ) : (
              <Editor
                height="100%"
                defaultLanguage="css"
                theme="vs-dark"
                value={outputCss}
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  fontSize: 14,
                  fontFamily: "'JetBrains Mono', monospace",
                  padding: { top: 16 },
                  scrollBeyondLastLine: false,
                  smoothScrolling: true,
                }}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

