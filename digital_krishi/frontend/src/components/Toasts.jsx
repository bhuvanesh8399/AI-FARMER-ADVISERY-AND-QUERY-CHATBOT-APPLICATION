import React, { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext();
export function useToast() { return useContext(ToastContext); }

export default function ToastsProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const add = useCallback((type, message, ttl = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ttl);
  }, []);

  const remove = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  return (
    <ToastContext.Provider value={{ add, remove }}>
      {children}
      <div className="toast-wrapper" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type || "info"}`}>{t.message}</div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
